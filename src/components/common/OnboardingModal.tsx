import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, Circle, Settings, Building2, Upload, CreditCard, Mail, Users, Package, ArrowRight, Sparkles, Banknote, FileText } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  path?: string;
  settingsTab?: 'company' | 'system' | 'documents' | 'payment' | 'email';
  completed: boolean;
}

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartSetup?: (path: string, tab?: 'company' | 'system' | 'documents' | 'payment' | 'email') => void;
}

export default function OnboardingModal({ isOpen, onClose, onStartSetup }: OnboardingModalProps) {
  const { user } = useAuth();
  const [steps, setSteps] = useState<OnboardingStep[]>([
    {
      id: 'company-info',
      title: 'Informations de l\'entreprise',
      description: 'Nom, adresse, téléphone, email, secteur d\'activité',
      icon: <Building2 className="w-5 h-5" />,
      path: 'Paramètres généraux',
      settingsTab: 'company',
      completed: false
    },
    {
      id: 'logo-stamp',
      title: 'Logo et cachet',
      description: 'Personnalisez vos documents avec votre logo et cachet',
      icon: <Upload className="w-5 h-5" />,
      path: 'Paramètres généraux',
      settingsTab: 'documents',
      completed: false
    },
    {
      id: 'bank-info',
      title: 'Informations bancaires',
      description: 'Ajoutez vos comptes bancaires dans la Banque Locale',
      icon: <Banknote className="w-5 h-5" />,
      path: 'Banque Locale',
      completed: false
    },
    {
      id: 'chart-of-accounts',
      title: 'Plan Comptable',
      description: 'Initialisez votre plan comptable pour la comptabilité',
      icon: <FileText className="w-5 h-5" />,
      path: 'Plan comptable',
      completed: false
    },
    {
      id: 'email-settings',
      title: 'Configuration email (optionnel)',
      description: 'Paramétrez l\'envoi automatique d\'emails',
      icon: <Mail className="w-5 h-5" />,
      path: 'Paramètres généraux',
      settingsTab: 'email',
      completed: false
    },
    {
      id: 'add-employees',
      title: 'Ajouter des utilisateurs',
      description: 'Invitez vos collaborateurs à rejoindre la plateforme',
      icon: <Users className="w-5 h-5" />,
      path: 'Salariés',
      completed: false
    },
    {
      id: 'add-products',
      title: 'Ajouter produits/services',
      description: 'Créez vos produits et services',
      icon: <Package className="w-5 h-5" />,
      path: 'Liste des services',
      completed: false
    },
    {
      id: 'add-clients',
      title: 'Ajouter clients',
      description: 'Créez votre premier client',
      icon: <Users className="w-5 h-5" />,
      path: 'Client',
      completed: false
    }
  ]);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && user?.companyId) {
      checkCompletionStatus();
    }
  }, [isOpen, user?.companyId]);

  const checkCompletionStatus = async () => {
    if (!user?.companyId) return;

    try {
      const { data: company } = await supabase
        .from('companies')
        .select('name, address, phone, email, business_sector, logo_url')
        .eq('id', user.companyId)
        .single();

      const { data: settings } = await supabase
        .from('company_settings')
        .select('invoice_prefix, quote_prefix, order_prefix, stamp_url')
        .eq('company_id', user.companyId)
        .single();

      const { data: banks } = await supabase
        .from('banks')
        .select('id')
        .eq('company_id', user.companyId)
        .limit(1);

      const { data: emailSettings } = await supabase
        .from('email_settings')
        .select('id')
        .eq('company_id', user.companyId)
        .single();

      const { data: employees } = await supabase
        .from('employees')
        .select('id')
        .eq('company_id', user.companyId);

      const { data: clients } = await supabase
        .from('customers')
        .select('id')
        .eq('company_id', user.companyId)
        .limit(1);

      const { data: products } = await supabase
        .from('products')
        .select('id')
        .eq('company_id', user.companyId)
        .limit(1);

      const { data: chartOfAccounts } = await supabase
        .from('chart_of_accounts')
        .select('id')
        .eq('company_id', user.companyId)
        .limit(1);

      setSteps(prevSteps => prevSteps.map(step => {
        switch (step.id) {
          case 'company-info':
            return {
              ...step,
              completed: !!(company?.name && company?.address && company?.phone && company?.email && company?.business_sector)
            };
          case 'logo-stamp':
            return {
              ...step,
              completed: !!(company?.logo_url || settings?.stamp_url)
            };
          case 'bank-info':
            return {
              ...step,
              completed: !!(banks && banks.length > 0)
            };
          case 'chart-of-accounts':
            return {
              ...step,
              completed: !!(chartOfAccounts && chartOfAccounts.length > 0)
            };
          case 'email-settings':
            return {
              ...step,
              completed: !!emailSettings
            };
          case 'add-employees':
            return {
              ...step,
              completed: !!(employees && employees.length > 0)
            };
          case 'add-products':
            return {
              ...step,
              completed: !!(products && products.length > 0)
            };
          case 'add-clients':
            return {
              ...step,
              completed: !!(clients && clients.length > 0)
            };
          default:
            return step;
        }
      }));
    } catch (error) {
          }
  };

  const completedCount = steps.filter(s => s.completed).length;
  const progressPercentage = Math.round((completedCount / steps.length) * 100);

  const handleClose = async () => {
    // Toujours sauvegarder que l'utilisateur a vu le modal
    if (user?.id) {
      setLoading(true);
      try {
        await supabase
          .from('profiles')
          .update({ has_seen_welcome: true })
          .eq('id', user.id);
      } catch (error) {
              } finally {
        setLoading(false);
      }
    }
    onClose();
  };

  const handleStartSetup = (path: string, tab?: 'company' | 'system' | 'documents' | 'payment' | 'email') => {
    
    // Fermer le modal immédiatement
    onClose();

    // Attendre que le modal soit fermé, puis naviguer
    if (onStartSetup) {
      setTimeout(() => {
                onStartSetup(path, tab);
      }, 150);
    } else {
          }
  };

  const handleStepClick = (step: OnboardingStep) => {
    const path = step.path || 'settings';
        handleStartSetup(path, step.settingsTab);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 rounded-t-lg">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-white bg-opacity-20 p-3 rounded-lg">
                <Sparkles className="w-8 h-8" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Bienvenue sur Lengo 360 !</h2>
                <p className="text-blue-100 mt-1">Commençons par configurer votre compte</p>
              </div>
            </div>
            <button
              onClick={handleClose}
              disabled={loading}
              className="text-white hover:bg-white hover:bg-opacity-20 rounded-lg p-2 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between text-sm mb-2">
              <span>Progression de la configuration</span>
              <span className="font-semibold">{completedCount}/{steps.length} étapes</span>
            </div>
            <div className="w-full bg-white bg-opacity-20 rounded-full h-3 overflow-hidden">
              <div
                className="bg-white h-full rounded-full transition-all duration-500 ease-out"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
            <div className="text-right text-sm mt-1 font-semibold">{progressPercentage}%</div>
          </div>
        </div>

        <div className="p-6">
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Pourquoi configurer votre compte ?
            </h3>
            <p className="text-gray-600">
              Pour profiter pleinement de Lengo 360 et générer des documents professionnels,
              nous vous recommandons de suivre ces étapes essentielles. Vous pourrez toujours
              modifier ces paramètres plus tard.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Étapes recommandées
            </h3>
            {steps.map((step, index) => (
              <div
                key={step.id}
                onClick={() => handleStepClick(step)}
                className={`border rounded-lg p-4 transition-all cursor-pointer ${
                  step.completed
                    ? 'bg-green-50 border-green-200'
                    : 'bg-white border-gray-200 hover:border-blue-300 hover:shadow-sm'
                }`}
              >
                <div className="flex items-start space-x-3">
                  <div className={`flex-shrink-0 ${step.completed ? 'text-green-600' : 'text-gray-400'}`}>
                    {step.completed ? (
                      <CheckCircle2 className="w-6 h-6" />
                    ) : (
                      <Circle className="w-6 h-6" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className={step.completed ? 'text-green-700' : 'text-blue-600'}>
                          {step.icon}
                        </div>
                        <h4 className={`font-semibold ${step.completed ? 'text-green-900' : 'text-gray-900'}`}>
                          {index + 1}. {step.title}
                        </h4>
                      </div>
                      {step.completed && (
                        <span className="text-xs font-medium text-green-600 bg-green-100 px-2 py-1 rounded">
                          Terminé
                        </span>
                      )}
                    </div>
                    <p className={`text-sm mt-1 ${step.completed ? 'text-green-700' : 'text-gray-600'}`}>
                      {step.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start space-x-3">
              <Sparkles className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-800">
                <p className="font-semibold mb-1">Astuce :</p>
                <p>
                  Vous pouvez accéder à ce guide à tout moment depuis le menu "Guide de démarrage"
                  dans votre tableau de bord.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleStartSetup}
              disabled={loading}
              className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-semibold flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <Settings className="w-5 h-5" />
              <span>Commencer la configuration</span>
              <ArrowRight className="w-5 h-5" />
            </button>
            <button
              onClick={handleClose}
              disabled={loading}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold disabled:opacity-50"
            >
              Plus tard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
