import { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, Loader, Bot, FileText, Lightbulb, X, MessageSquare, Coins, ShoppingCart, AlertTriangle, Trash2, Clock, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import AITokensManager from './AITokensManager';
import { sanitizeHtml } from '../../utils/sanitize';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface Conversation {
  id: string;
  title: string;
  assistance_type: 'decision' | 'writing';
  last_message: string;
  messages_count: number;
  created_at: Date;
  updated_at: Date;
}

interface TokenBalance {
  tokens_balance: number;
  total_purchased: number;
  total_used: number;
}

export default function YiriAIAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [assistanceType, setAssistanceType] = useState<'decision' | 'writing' | null>(null);
  const [tokenBalance, setTokenBalance] = useState<TokenBalance | null>(null);
  const [loadingBalance, setLoadingBalance] = useState(true);
  const [showTokensManager, setShowTokensManager] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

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

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    loadTokenBalance();
    loadConversations();
  }, []);

  const loadTokenBalance = async () => {
    try {
      setLoadingBalance(true);
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) return;

      const { data: balance } = await supabase
        .from('ai_tokens_balance')
        .select('*')
        .eq('company_id', profile.company_id)
        .single();

      if (balance) {
        setTokenBalance(balance);
      } else {
        setTokenBalance({
          tokens_balance: 100,
          total_purchased: 0,
          total_used: 0
        });
      }
    } catch (error) {
    } finally {
      setLoadingBalance(false);
    }
  };

  const loadConversations = async () => {
    try {
      setLoadingConversations(true);
      const { data, error } = await supabase
        .from('yiri_ai_conversations')
        .select('*')
        .order('updated_at', { ascending: false });

      if (error) throw error;

      if (data) {
        setConversations(data.map(conv => ({
          ...conv,
          created_at: new Date(conv.created_at),
          updated_at: new Date(conv.updated_at)
        })));
      }
    } catch (error) {
    } finally {
      setLoadingConversations(false);
    }
  };

  const loadConversationMessages = async (conversationId: string) => {
    try {
      const { data, error } = await supabase
        .from('yiri_ai_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      if (data) {
        setMessages(data.map(msg => ({
          role: msg.role as 'user' | 'assistant',
          content: msg.content,
          timestamp: new Date(msg.created_at)
        })));
      }
    } catch (error) {
    }
  };

  const saveConversation = async (type: 'decision' | 'writing') => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) return null;

      const firstUserMessage = messages.find(m => m.role === 'user');
      const title = firstUserMessage?.content.slice(0, 50) || 'Nouvelle conversation';

      const { data: conversation, error } = await supabase
        .from('yiri_ai_conversations')
        .insert({
          company_id: profile.company_id,
          user_id: user?.id,
          title,
          assistance_type: type,
          last_message: messages[messages.length - 1]?.content.slice(0, 100) || '',
          messages_count: messages.length
        })
        .select()
        .single();

      if (error) throw error;

      return conversation.id;
    } catch (error) {
      return null;
    }
  };

  const saveMessage = async (conversationId: string, role: 'user' | 'assistant', content: string) => {
    try {
      const { error } = await supabase
        .from('yiri_ai_messages')
        .insert({
          conversation_id: conversationId,
          role,
          content
        });

      if (error) throw error;
    } catch (error) {
    }
  };

  const deleteConversation = async (conversationId: string) => {
    try {
      const { error } = await supabase
        .from('yiri_ai_conversations')
        .delete()
        .eq('id', conversationId);

      if (error) throw error;

      setConversations(conversations.filter(c => c.id !== conversationId));
      if (currentConversationId === conversationId) {
        setCurrentConversationId(null);
        setMessages([]);
        setAssistanceType(null);
      }
    } catch (error) {
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || loading) return;

    if (!tokenBalance || tokenBalance.tokens_balance < 1) {
      const errorMessage: Message = {
        role: 'assistant',
        content: 'Vous n\'avez plus de tokens disponibles. Veuillez acheter des tokens pour continuer à utiliser Yiri AI.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
      setShowTokensManager(true);
      return;
    }

    const userMessage: Message = {
      role: 'user',
      content: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const messageContent = inputMessage;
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

      let convId = currentConversationId;
      if (!convId && assistanceType) {
        convId = await saveConversation(assistanceType);
        setCurrentConversationId(convId);
      }

      if (convId) {
        await saveMessage(convId, 'user', messageContent);
      }

      const { data: settingsData } = await supabase
        .from('ai_settings')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (!settingsData) {
        throw new Error('Aucun modèle IA actif trouvé');
      }

      const systemPrompt = assistanceType === 'decision'
        ? "Tu es Yiri AI, un assistant spécialisé dans l'aide à la décision. Tu aides les professionnels à analyser des situations, peser le pour et le contre, et prendre des décisions éclairées. Réponds de manière structurée et analytique."
        : "Tu es Yiri AI, un assistant spécialisé dans la rédaction professionnelle. Tu aides à rédiger des emails, des propositions, des rapports et tout type de document professionnel. Réponds de manière claire et professionnelle.";

      const conversationHistory = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      const { data, error } = await supabase.functions.invoke('yiri-ai-chat', {
        body: {
          messages: [
            { role: 'system', content: systemPrompt },
            ...conversationHistory,
            { role: 'user', content: messageContent }
          ],
          model: settingsData.default_model,
          provider: settingsData.active_provider,
          company_id: profile.company_id,
          user_id: user?.id,
          assistance_type: assistanceType
        }
      });

      if (error) throw error;

      if (!data.success) {
        if (data.error === 'insufficient_tokens') {
          throw new Error(`Tokens insuffisants. Vous avez ${data.balance} tokens mais ${data.required} sont nécessaires.`);
        }
        throw new Error(data.error || 'Erreur inconnue');
      }

      const assistantMessage: Message = {
        role: 'assistant',
        content: data.message,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);

      if (convId) {
        await saveMessage(convId, 'assistant', data.message);
      }

      if (data.new_balance !== undefined) {
        setTokenBalance(prev => prev ? { ...prev, tokens_balance: data.new_balance } : null);
      }

      await loadTokenBalance();
      await loadConversations();
    } catch (error: any) {
      const errorMessage: Message = {
        role: 'assistant',
        content: error.message || 'Désolé, une erreur est survenue. Veuillez réessayer.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const startNewConversation = (type: 'decision' | 'writing') => {
    setAssistanceType(type);
    setCurrentConversationId(null);
    setMessages([]);
    const welcomeMessage: Message = {
      role: 'assistant',
      content: type === 'decision'
        ? "Bonjour ! Je suis Yiri AI, votre assistant d'aide à la décision. Décrivez-moi la situation et je vous aiderai à analyser les options et prendre une décision éclairée."
        : "Bonjour ! Je suis Yiri AI, votre assistant de rédaction. Dites-moi ce que vous souhaitez rédiger et je vous aiderai à créer un document professionnel.",
      timestamp: new Date()
    };
    setMessages([welcomeMessage]);
  };

  const openConversation = async (conversation: Conversation) => {
    setCurrentConversationId(conversation.id);
    setAssistanceType(conversation.assistance_type);
    await loadConversationMessages(conversation.id);
  };

  const getTokenColor = () => {
    if (!tokenBalance) return 'text-gray-600';
    if (tokenBalance.tokens_balance === 0) return 'text-red-600';
    if (tokenBalance.tokens_balance < 50) return 'text-orange-600';
    return 'text-green-600';
  };

  const filteredConversations = conversations.filter(conv =>
    conv.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.last_message.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredConversations.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedConversations = filteredConversations.slice(startIndex, startIndex + itemsPerPage);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  if (showTokensManager) {
    return <AITokensManager onBack={() => {
      setShowTokensManager(false);
      loadTokenBalance();
    }} />;
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
            <div className="flex-1">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold mb-2 flex items-center gap-2">
                <img
                  src="/yiri-logo.svg"
                  alt="Yiri AI"
                  className="w-8 h-8 sm:w-10 sm:h-10 object-contain"
                />
                <span className="truncate">Yiri AI - Assistant Intelligent</span>
              </h1>
              <p className="text-sm sm:text-base text-gray-600">
                Votre assistant pour l'aide à la décision et la rédaction professionnelle
              </p>
            </div>

            <div className="sm:text-right shrink-0">
              {loadingBalance ? (
                <div className="flex items-center gap-2 text-gray-400 text-sm">
                  <Loader className="animate-spin" size={18} />
                  <span>Chargement...</span>
                </div>
              ) : (
                <div>
                  <div className={`flex items-center gap-2 text-xl sm:text-2xl font-bold ${getTokenColor()}`}>
                    <Coins size={24} className="sm:w-7 sm:h-7" />
                    <span>{tokenBalance?.tokens_balance || 0}</span>
                  </div>
                  <div className="text-xs sm:text-sm text-gray-600">Tokens disponibles</div>
                  {tokenBalance && tokenBalance.tokens_balance < 50 && (
                    <button
                      onClick={() => setShowTokensManager(true)}
                      className="mt-2 bg-blue-600 text-white px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg hover:bg-blue-700 text-xs sm:text-sm flex items-center gap-2"
                    >
                      <ShoppingCart size={14} className="sm:w-4 sm:h-4" />
                      <span>Acheter des tokens</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {tokenBalance && tokenBalance.tokens_balance === 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 sm:p-4 mb-4 flex items-start gap-2 sm:gap-3">
              <AlertTriangle className="text-red-600 flex-shrink-0 mt-0.5" size={18} />
              <div className="flex-1">
                <h3 className="text-sm sm:text-base font-semibold text-red-900 mb-1">Tokens épuisés</h3>
                <p className="text-xs sm:text-sm text-red-700 mb-2 sm:mb-3">
                  Vous n'avez plus de tokens disponibles. Achetez des tokens pour continuer à utiliser Yiri AI.
                </p>
                <button
                  onClick={() => setShowTokensManager(true)}
                  className="bg-red-600 text-white px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg hover:bg-red-700 text-xs sm:text-sm flex items-center gap-2"
                >
                  <ShoppingCart size={14} className="sm:w-4 sm:h-4" />
                  <span>Acheter des tokens maintenant</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {!assistanceType ? (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
              <button
                onClick={() => startNewConversation('decision')}
                className="bg-white rounded-lg shadow-md p-4 sm:p-6 lg:p-8 hover:shadow-xl transition-all text-left border-2 border-transparent hover:border-blue-600 active:scale-95"
              >
                <div className="flex items-center gap-3 mb-3 sm:mb-4">
                  <div className="bg-blue-100 p-2 sm:p-3 rounded-lg">
                    <Lightbulb className="text-blue-600" size={24} />
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold">Aide à la Décision</h2>
                </div>
                <p className="text-sm sm:text-base text-gray-600">
                  Analysez des situations, pesez le pour et le contre, et prenez des décisions éclairées avec l'aide de l'IA.
                </p>
              </button>

              <button
                onClick={() => startNewConversation('writing')}
                className="bg-white rounded-lg shadow-md p-4 sm:p-6 lg:p-8 hover:shadow-xl transition-all text-left border-2 border-transparent hover:border-green-600 active:scale-95"
              >
                <div className="flex items-center gap-3 mb-3 sm:mb-4">
                  <div className="bg-green-100 p-2 sm:p-3 rounded-lg">
                    <FileText className="text-green-600" size={24} />
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold">Aide à la Rédaction</h2>
                </div>
                <p className="text-sm sm:text-base text-gray-600">
                  Rédigez des emails, propositions, rapports et documents professionnels avec l'assistance de l'IA.
                </p>
              </button>
            </div>

            {conversations.length > 0 && (
              <div className="bg-white rounded-lg shadow-md p-3 sm:p-4 lg:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                  <h2 className="text-lg sm:text-xl font-bold flex items-center gap-2">
                    <Clock className="text-blue-600" size={20} />
                    <span>Historique des conversations</span>
                  </h2>
                  <span className="text-xs sm:text-sm text-gray-500">
                    {conversations.length} conversation{conversations.length > 1 ? 's' : ''}
                  </span>
                </div>

                <div className="mb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      placeholder="Rechercher..."
                      className="w-full pl-9 pr-3 py-2 text-sm sm:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {loadingConversations ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader className="animate-spin text-blue-600" size={24} />
                  </div>
                ) : filteredConversations.length === 0 ? (
                  <div className="text-center py-8 text-sm sm:text-base text-gray-500">
                    {searchQuery ? 'Aucune conversation trouvée' : 'Aucune conversation'}
                  </div>
                ) : (
                  <>
                    {/* Mobile: Cards */}
                    <div className="lg:hidden space-y-3">
                      {paginatedConversations.map((conversation) => (
                        <div
                          key={conversation.id}
                          onClick={() => openConversation(conversation)}
                          className="bg-white border border-gray-200 rounded-lg p-3 hover:shadow-md transition-all cursor-pointer active:scale-98"
                        >
                          <div className="flex items-start justify-between gap-3 mb-2">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              {conversation.assistance_type === 'decision' ? (
                                <div className="flex items-center gap-2">
                                  <Lightbulb className="text-blue-600 flex-shrink-0" size={16} />
                                  <span className="text-xs text-blue-600 font-medium">Décision</span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2">
                                  <FileText className="text-green-600 flex-shrink-0" size={16} />
                                  <span className="text-xs text-green-600 font-medium">Rédaction</span>
                                </div>
                              )}
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm('Êtes-vous sûr de vouloir supprimer cette conversation ?')) {
                                  deleteConversation(conversation.id);
                                }
                              }}
                              className="text-red-500 hover:text-red-700 p-1.5 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>

                          <h3 className="text-sm font-medium text-gray-900 mb-1 line-clamp-1">
                            {conversation.title}
                          </h3>
                          <p className="text-xs text-gray-500 mb-2 line-clamp-2">
                            {conversation.last_message}
                          </p>

                          <div className="flex items-center justify-between text-xs text-gray-500">
                            <div className="flex items-center gap-1">
                              <MessageSquare size={14} />
                              <span>{conversation.messages_count}</span>
                            </div>
                            <span>
                              {new Date(conversation.updated_at).toLocaleDateString('fr-FR', {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop: Table */}
                    <div className="hidden lg:block overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Type
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Titre
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Aperçu
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Messages
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Date
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {paginatedConversations.map((conversation) => (
                            <tr
                              key={conversation.id}
                              className="hover:bg-gray-50 cursor-pointer transition-colors"
                              onClick={() => openConversation(conversation)}
                            >
                              <td className="px-4 py-4 whitespace-nowrap">
                                <div className="flex items-center">
                                  {conversation.assistance_type === 'decision' ? (
                                    <div className="flex items-center gap-2">
                                      <Lightbulb className="text-blue-600" size={18} />
                                      <span className="text-sm text-blue-600 font-medium">Décision</span>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-2">
                                      <FileText className="text-green-600" size={18} />
                                      <span className="text-sm text-green-600 font-medium">Rédaction</span>
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <div className="text-sm font-medium text-gray-900 truncate max-w-xs">
                                  {conversation.title}
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <div className="text-sm text-gray-500 truncate max-w-xs">
                                  {conversation.last_message}
                                </div>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap">
                                <div className="flex items-center gap-1 text-sm text-gray-600">
                                  <MessageSquare size={16} />
                                  <span>{conversation.messages_count}</span>
                                </div>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap">
                                <div className="text-sm text-gray-500">
                                  {new Date(conversation.updated_at).toLocaleDateString('fr-FR', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </div>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (confirm('Êtes-vous sûr de vouloir supprimer cette conversation ?')) {
                                      deleteConversation(conversation.id);
                                    }
                                  }}
                                  className="text-red-500 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition-colors"
                                  title="Supprimer"
                                >
                                  <Trash2 size={18} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {totalPages > 1 && (
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 pt-4 border-t">
                        <div className="text-xs sm:text-sm text-gray-600 order-2 sm:order-1">
                          {startIndex + 1}-{Math.min(startIndex + itemsPerPage, filteredConversations.length)} / {filteredConversations.length}
                        </div>
                        <div className="flex items-center gap-2 order-1 sm:order-2">
                          <button
                            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                            disabled={currentPage === 1}
                            className="p-1.5 sm:p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <ChevronLeft size={18} />
                          </button>
                          <div className="flex items-center gap-1">
                            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                              <button
                                key={page}
                                onClick={() => setCurrentPage(page)}
                                className={`px-2 sm:px-3 py-1 text-sm rounded-lg ${
                                  currentPage === page
                                    ? 'bg-blue-600 text-white'
                                    : 'border border-gray-300 hover:bg-gray-50'
                                }`}
                              >
                                {page}
                              </button>
                            ))}
                          </div>
                          <button
                            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                            disabled={currentPage === totalPages}
                            className="p-1.5 sm:p-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <ChevronRight size={18} />
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className={`p-3 sm:p-4 border-b flex items-center justify-between ${
              assistanceType === 'decision' ? 'bg-blue-50' : 'bg-green-50'
            }`}>
              <div className="flex items-center gap-2">
                {assistanceType === 'decision' ? (
                  <Lightbulb className="text-blue-600" size={18} />
                ) : (
                  <FileText className="text-green-600" size={18} />
                )}
                <span className="font-semibold text-sm sm:text-base truncate">
                  {assistanceType === 'decision' ? 'Aide à la Décision' : 'Aide à la Rédaction'}
                </span>
              </div>
              <button
                onClick={() => {
                  setAssistanceType(null);
                  setMessages([]);
                }}
                className="text-gray-500 hover:text-gray-700 p-1.5 hover:bg-white rounded-lg transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="h-[400px] sm:h-[500px] lg:h-[550px] overflow-y-auto p-3 sm:p-4 lg:p-6 space-y-3 sm:space-y-4">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex gap-2 sm:gap-3 ${
                    message.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {message.role === 'assistant' && (
                    <div className="flex-shrink-0">
                      <img
                        src="/yiri-logo.svg"
                        alt="Yiri AI"
                        className="w-8 h-8 sm:w-10 sm:h-10 object-contain"
                      />
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] sm:max-w-[80%] lg:max-w-[70%] rounded-lg p-3 sm:p-4 ${
                      message.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    <div
                      className="text-xs sm:text-sm whitespace-pre-wrap leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: formatMessageContent(message.content) }}
                    />
                    <div
                      className={`text-xs mt-1.5 sm:mt-2 ${
                        message.role === 'user' ? 'text-blue-100' : 'text-gray-500'
                      }`}
                    >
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
                    </div>
                  </div>
                  {message.role === 'user' && (
                    <div className="flex-shrink-0">
                      <div className="bg-blue-600 p-1.5 sm:p-2 rounded-full">
                        <MessageSquare className="text-white" size={16} />
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="flex gap-2 sm:gap-3 justify-start">
                  <div className="flex-shrink-0">
                    <img
                      src="/yiri-logo.svg"
                      alt="Yiri AI"
                      className="w-8 h-8 sm:w-10 sm:h-10 object-contain"
                    />
                  </div>
                  <div className="bg-gray-100 rounded-lg p-3 sm:p-4">
                    <Loader className="animate-spin text-blue-600" size={18} />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-3 sm:p-4 border-t">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                  placeholder="Tapez votre message..."
                  className="flex-1 px-3 py-2 sm:px-4 sm:py-2.5 text-sm sm:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={loading || (tokenBalance?.tokens_balance || 0) === 0}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={loading || !inputMessage.trim() || (tokenBalance?.tokens_balance || 0) === 0}
                  className="bg-blue-600 text-white px-4 py-2 sm:px-6 sm:py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 flex-shrink-0"
                >
                  <Send size={16} className="sm:w-5 sm:h-5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
