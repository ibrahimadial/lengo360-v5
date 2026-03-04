import { useState, useRef, useEffect } from 'react';
import { Send, Loader, Bot, Trash2, MessageSquare, Sparkles, Menu, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { sanitizeHtml } from '../../utils/sanitize';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  created_at: Date;
  updated_at: Date;
}

export default function YiriAIChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const formatMessageContent = (content: string) => {
    let formatted = content;

    // Nettoyer les astérisques isolés en début de ligne (au cas où l'IA les utilise quand même)
    formatted = formatted.replace(/^\*\s+(.+)$/gm, '- $1');

    // Convertir **texte** en gras
    formatted = formatted.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // Convertir les listes avec - en début de ligne
    formatted = formatted.replace(/^-\s+(.+)$/gm, '<div class="pl-6 my-1 flex items-start"><span class="mr-2">•</span><span>$1</span></div>');

    // Convertir les numéros de liste
    formatted = formatted.replace(/^(\d+)\.\s+(.+)$/gm, '<div class="pl-6 my-1 flex items-start"><span class="mr-2 font-medium">$1.</span><span>$2</span></div>');

    // Ajouter des espacements entre les paragraphes (double saut de ligne)
    formatted = formatted.replace(/\n\n/g, '<div class="my-3"></div>');

    // Convertir les sauts de ligne simples en <br>
    formatted = formatted.replace(/\n/g, '<br>');

    // ✅ SÉCURITÉ: Sanitiser le HTML pour prévenir les XSS
    return sanitizeHtml(formatted, {
      ALLOWED_TAGS: ['strong', 'br', 'div', 'span', 'code', 'pre'],
      ALLOWED_ATTR: ['class']
    });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      setLoadingConversations(true);
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) return;

      const { data, error } = await supabase
        .from('yiri_ai_conversations')
        .select('*')
        .eq('company_id', profile.company_id)
        .eq('assistance_type', 'chat')
        .order('updated_at', { ascending: false });

      if (error) throw error;

      if (data) {
        setConversations(data.map(conv => ({
          id: conv.id,
          title: conv.title,
          messages: (conv.messages || []).map((msg: any) => ({
            ...msg,
            timestamp: msg.timestamp instanceof Date ? msg.timestamp : new Date(msg.timestamp)
          })),
          created_at: new Date(conv.created_at),
          updated_at: new Date(conv.updated_at)
        })));
      }
    } catch (error) {
    } finally {
      setLoadingConversations(false);
    }
  };

  const loadConversation = (conversation: Conversation) => {
    setCurrentConversationId(conversation.id);
    // Convertir les timestamps en objets Date
    const formattedMessages = (conversation.messages || []).map(msg => ({
      ...msg,
      timestamp: msg.timestamp instanceof Date ? msg.timestamp : new Date(msg.timestamp)
    }));
    setMessages(formattedMessages);
  };

  const startNewConversation = () => {
    setCurrentConversationId(null);
    setMessages([]);
    setInputMessage('');
  };

  const deleteConversation = async (conversationId: string) => {
    if (!confirm('Voulez-vous vraiment supprimer cette conversation?')) return;

    try {
      setDeleteError(null);

      const { data, error } = await supabase.rpc('delete_yiri_ai_conversation', {
        conversation_id: conversationId
      });

      if (error) throw error;

      if (!data.success) {
        throw new Error(data.error || 'Échec de la suppression');
      }

      if (currentConversationId === conversationId) {
        startNewConversation();
      }

      await loadConversations();
    } catch (error: any) {
      setDeleteError(`Erreur: ${error.message || 'Impossible de supprimer'}`);
      setTimeout(() => setDeleteError(null), 5000);
    }
  };

  const saveConversation = async (conversationMessages: Message[]) => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) return;

      const title = conversationMessages[0]?.content.substring(0, 50) || 'Nouvelle conversation';
      const lastMessage = conversationMessages[conversationMessages.length - 1]?.content || '';

      if (currentConversationId) {
        await supabase
          .from('yiri_ai_conversations')
          .update({
            messages: conversationMessages,
            last_message: lastMessage,
            messages_count: conversationMessages.length,
            updated_at: new Date().toISOString()
          })
          .eq('id', currentConversationId);
      } else {
        const { data, error } = await supabase
          .from('yiri_ai_conversations')
          .insert({
            company_id: profile.company_id,
            user_id: user?.id,
            title: title,
            assistance_type: 'chat',
            messages: conversationMessages,
            last_message: lastMessage,
            messages_count: conversationMessages.length,
            tokens_used: 0
          })
          .select()
          .single();

        if (error) throw error;
        if (data) setCurrentConversationId(data.id);
      }

      loadConversations();
    } catch (error) {
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || loading) return;

    const userMessage: Message = {
      role: 'user',
      content: inputMessage.trim(),
      timestamp: new Date()
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputMessage('');
    setLoading(true);

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) {
        throw new Error('Profil non trouvé');
      }

      const conversationMessages = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      conversationMessages.push({
        role: 'user',
        content: userMessage.content
      });

      const { data, error } = await supabase.functions.invoke('yiri-ai-chat', {
        body: {
          messages: conversationMessages,
          company_id: profile.company_id,
          user_id: user?.id,
          assistance_type: 'chat'
        }
      });

      if (error) throw error;

      if (!data.success) {
        throw new Error(data.error || 'Erreur lors de la génération de la réponse');
      }

      const assistantMessage: Message = {
        role: 'assistant',
        content: data.message || 'Désolé, je n\'ai pas pu générer une réponse.',
        timestamp: new Date()
      };

      const updatedMessages = [...newMessages, assistantMessage];
      setMessages(updatedMessages);

      await saveConversation(updatedMessages);
    } catch (error: any) {
      const errorMessage: Message = {
        role: 'assistant',
        content: `Erreur: ${error.message || 'Impossible d\'envoyer le message. Veuillez réessayer.'}`,
        timestamp: new Date()
      };
      setMessages([...newMessages, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="h-full relative bg-gray-50 lg:bg-transparent">
      {/* Mobile: Overlay backdrop */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Layout Container */}
      <div className="h-full lg:flex">
        {/* Sidebar - Hidden on mobile, shows as drawer when open */}
        <div
          className={`
            fixed lg:static inset-y-0 left-0 z-50
            w-[85vw] max-w-[320px] lg:w-80
            border-r border-gray-200 flex-col bg-gray-50
            transition-transform duration-300 lg:transition-none
            ${isSidebarOpen ? 'flex' : 'hidden lg:flex'}
          `}
        >
        {/* Sidebar Header */}
        <div className="p-3 sm:p-4 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center justify-between lg:justify-center mb-3 gap-2 min-w-0">
            <h2 className="text-sm font-semibold text-gray-700 lg:hidden truncate min-w-0 flex-1">Conversations</h2>
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors lg:hidden flex-shrink-0"
              aria-label="Fermer"
            >
              <X size={20} className="text-gray-600" />
            </button>
          </div>

          <button
            onClick={() => {
              startNewConversation();
              setIsSidebarOpen(false);
            }}
            className="w-full px-3 py-2 sm:px-4 sm:py-2.5 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:opacity-90 transition-opacity flex items-center justify-center gap-2 text-sm sm:text-base min-w-0"
          >
            <MessageSquare size={16} className="sm:w-5 sm:h-5 flex-shrink-0" />
            <span className="font-medium truncate min-w-0">Nouvelle conversation</span>
          </button>

          {deleteError && (
            <div className="mt-2 p-2 bg-red-100 text-red-700 text-xs rounded break-words">
              {deleteError}
            </div>
          )}
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-4 min-w-0">
          <h3 className="text-xs font-semibold text-gray-500 uppercase mb-3 truncate min-w-0">
            Historique
          </h3>

          {loadingConversations ? (
            <div className="flex justify-center py-8">
              <Loader className="animate-spin text-purple-600" size={24} />
            </div>
          ) : conversations.length === 0 ? (
            <div className="text-center py-8">
              <MessageSquare size={32} className="mx-auto text-gray-300 mb-2 flex-shrink-0" />
              <p className="text-sm text-gray-500">
                Aucune conversation
              </p>
            </div>
          ) : (
            <div className="space-y-2 min-w-0">
              {conversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`group relative p-2.5 sm:p-3 rounded-lg transition-all cursor-pointer overflow-hidden ${
                    currentConversationId === conv.id
                      ? 'bg-purple-100 border border-purple-300 shadow-sm'
                      : 'bg-white hover:bg-gray-100 border border-gray-200 hover:shadow-sm'
                  }`}
                  onClick={() => {
                    loadConversation(conv);
                    setIsSidebarOpen(false);
                  }}
                >
                  <div className="pr-6 min-w-0 w-full">
                    <p className="text-xs sm:text-sm font-medium text-gray-900 truncate w-full">
                      {conv.title}
                    </p>
                    <p className="text-[10px] sm:text-xs text-gray-500 mt-0.5 truncate w-full">
                      {new Date(conv.updated_at).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      deleteConversation(conv.id);
                    }}
                    className="absolute top-1.5 right-1.5 p-1 hover:bg-red-100 rounded transition-all opacity-0 group-hover:opacity-100 flex-shrink-0"
                    title="Supprimer cette conversation"
                  >
                    <Trash2 size={14} className="text-red-600 hover:text-red-700" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col h-full bg-white">
          {/* Mobile Header with Menu Button */}
          <div className="lg:hidden border-b border-gray-200 bg-white px-3 py-3 sm:px-4 sm:py-4 flex items-center gap-3 flex-shrink-0">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <Menu size={20} className="text-gray-700" />
          </button>
          <div className="flex items-center gap-2">
            <img
              src="/yiri-logo.svg"
              alt="Yiri AI"
              className="w-6 h-6 object-contain"
            />
            <h1 className="text-base font-semibold text-gray-900">Yiri AI</h1>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 lg:p-6">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center px-4">
              <div className="text-center max-w-md w-full">
                <div className="inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 mb-3 sm:mb-4">
                  <img
                    src="/yiri-logo.svg"
                    alt="Yiri AI"
                    className="w-12 h-12 sm:w-16 sm:h-16 object-contain"
                  />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">
                  Bonjour! Je suis Yiri AI
                </h2>
                <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6">
                  Posez-moi n'importe quelle question et je ferai de mon mieux pour vous aider.
                </p>
                <div className="grid grid-cols-2 gap-2 sm:gap-3 text-sm">
                  <div className="p-3 bg-purple-50 rounded-lg text-left">
                    <img
                      src="/yiri-logo.svg"
                      alt="Yiri AI"
                      className="w-5 h-5 sm:w-6 sm:h-6 object-contain mb-2"
                    />
                    <p className="text-gray-700 text-xs sm:text-sm">Assistance générale</p>
                  </div>
                  <div className="p-3 bg-blue-50 rounded-lg text-left">
                    <MessageSquare size={20} className="text-blue-600 mb-2 w-5 h-5 sm:w-6 sm:h-6" />
                    <p className="text-gray-700 text-xs sm:text-sm">Questions-réponses</p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 sm:space-y-4">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex gap-2 sm:gap-3 ${
                    message.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {message.role === 'assistant' && (
                    <div className="flex-shrink-0 w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center">
                      <img
                        src="/yiri-logo.svg"
                        alt="Yiri AI"
                        className="w-7 h-7 sm:w-8 sm:h-8 object-contain rounded-full"
                      />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] sm:max-w-[80%] lg:max-w-[70%] rounded-2xl px-3 py-2 sm:px-4 sm:py-3 ${
                      message.role === 'user'
                        ? 'bg-gradient-to-br from-purple-600 to-blue-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    <div
                      className="text-xs sm:text-sm leading-relaxed"
                      dangerouslySetInnerHTML={{
                        __html: message.role === 'assistant'
                          ? formatMessageContent(message.content)
                          : message.content.replace(/\n/g, '<br>')
                      }}
                    />
                    <p className={`text-xs mt-1.5 sm:mt-2 ${
                      message.role === 'user' ? 'text-purple-100' : 'text-gray-500'
                    }`}>
                      {message.timestamp && typeof message.timestamp.toLocaleTimeString === 'function'
                        ? message.timestamp.toLocaleTimeString('fr-FR', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })
                        : new Date(message.timestamp).toLocaleTimeString('fr-FR', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })
                      }
                    </p>
                  </div>

                  {message.role === 'user' && (
                    <div className="flex-shrink-0 w-7 h-7 sm:w-8 sm:h-8 bg-gray-300 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs sm:text-sm font-medium">
                        {user?.email?.[0].toUpperCase()}
                      </span>
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex gap-2 sm:gap-3 justify-start">
                  <div className="flex-shrink-0 w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center">
                    <img
                      src="/yiri-logo.svg"
                      alt="Yiri AI"
                      className="w-7 h-7 sm:w-8 sm:h-8 object-contain rounded-full"
                    />
                  </div>
                  <div className="bg-gray-100 rounded-2xl px-3 py-2 sm:px-4 sm:py-3">
                    <Loader className="animate-spin text-purple-600" size={16} />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="border-t border-gray-200 p-3 sm:p-4 bg-white">
          <div className="flex gap-2 sm:gap-3">
            <textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Posez votre question..."
              className="flex-1 px-3 py-2 sm:px-4 sm:py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-600 resize-none text-sm sm:text-base"
              rows={1}
              disabled={loading}
            />
            <button
              onClick={sendMessage}
              disabled={!inputMessage.trim() || loading}
              className="px-4 py-2 sm:px-6 sm:py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
            >
              {loading ? (
                <Loader className="animate-spin" size={18} />
              ) : (
                <Send size={18} className="sm:w-5 sm:h-5" />
              )}
            </button>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
