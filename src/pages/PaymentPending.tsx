import { useState, useEffect } from 'react';
import { Smartphone, CheckCircle, XCircle, ArrowLeft, Loader } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export default function PaymentPending() {
  const [status, setStatus] = useState<'pending' | 'success' | 'failed' | 'timeout'>('pending');
  const [paymentDetails, setPaymentDetails] = useState<any>(null);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [planName, setPlanName] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const transactionId = params.get('transaction');
    const planId = params.get('plan');
    const billingCycle = params.get('cycle');
    const amount = params.get('amount');

    if (!transactionId) {
      window.location.href = '/dashboard';
      return;
    }

    setPaymentDetails({
      transactionId,
      planId,
      billingCycle,
      amount,
    });

    if (planId) {
      loadPlanName(planId);
    }

    let elapsedSeconds = 0;
    const timer = setInterval(() => {
      elapsedSeconds += 1;
      setTimeElapsed(elapsedSeconds);

      if (elapsedSeconds >= 300) {
        setStatus('timeout');
        clearInterval(timer);
      }
    }, 1000);

    const checkInterval = setInterval(async () => {
      await checkPaymentStatus(transactionId);
    }, 3000);

    const realtimeChannel = supabase
      .channel(`payment_${transactionId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'subscription_payments',
        filter: `transaction_id=eq.${transactionId}`
      }, async (payload: any) => {
                if (payload.new.status === 'completed') {
                    await checkPaymentStatus(transactionId);
        } else if (payload.new.status === 'failed') {
                    setStatus('failed');
        }
      })
      .subscribe((status) => {
              });

    return () => {
      clearInterval(timer);
      clearInterval(checkInterval);
      supabase.removeChannel(realtimeChannel);
    };
  }, []);

  const loadPlanName = async (planId: string) => {
    try {
      const { data } = await supabase
        .from('subscription_plans')
        .select('name')
        .eq('id', planId)
        .single();

      if (data) {
        setPlanName(data.name);
      }
    } catch (error) {
          }
  };

  const checkPaymentStatus = async (transactionId: string) => {
    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/check-payment-status`;

      try {
        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ pay_id: transactionId }),
        });

        if (response.ok) {
          const result = await response.json();
          
          if (result.lengo_status === 'SUCCESS' || result.payment_status === 'completed') {
                      }
        }
      } catch (apiError) {
              }

      const { data: subscriptionPayment, error: paymentError } = await supabase
        .from('subscription_payments')
        .select('status, subscription_id')
        .eq('transaction_id', transactionId)
        .maybeSingle();

      if (paymentError) {
                return;
      }

      if (!subscriptionPayment) {
                return;
      }

      
      if (subscriptionPayment.status === 'completed') {
        const { data: subscription, error: subscriptionError } = await supabase
          .from('company_subscriptions')
          .select('status')
          .eq('id', subscriptionPayment.subscription_id)
          .maybeSingle();

        if (subscriptionError) {
                    return;
        }

        
        if (subscription?.status === 'active') {
          setStatus('success');
          setTimeout(() => {
            window.location.href = `/payment-success?transaction=${transactionId}&type=subscription&amount=${paymentDetails?.amount}`;
          }, 1500);
        }
      } else if (subscriptionPayment.status === 'failed') {
        setStatus('failed');
      }
    } catch (error) {
          }
  };

  const handleCancel = () => {
    if (confirm('Voulez-vous vraiment annuler ce paiement ?')) {
      window.location.href = '/tarifs';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
      <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-float"></div>
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-200/20 rounded-full blur-3xl" style={{ animationDelay: '2s' }}></div>

      <div className="max-w-2xl w-full relative z-10">
        <button
          onClick={handleCancel}
          className="flex items-center gap-2 text-gray-600 hover:text-primary mb-6 transition-colors"
        >
          <ArrowLeft size={20} />
          Annuler
        </button>

        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          {status === 'pending' && (
            <>
              <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-8 py-12 text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full mb-4 animate-pulse">
                  <Smartphone size={40} />
                </div>
                <h1 className="text-3xl font-black mb-2">En attente de confirmation...</h1>
                <p className="text-white/90 text-lg">
                  Veuillez confirmer le paiement sur votre téléphone
                </p>
              </div>

              <div className="p-8">
                <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-6 mb-6">
                  <h2 className="font-bold text-blue-900 mb-4 flex items-center gap-2">
                    <Smartphone className="text-blue-600" size={20} />
                    Instructions de paiement
                  </h2>
                  <ol className="space-y-3">
                    <li className="flex items-start gap-3">
                      <span className="flex items-center justify-center w-6 h-6 bg-blue-500 text-white rounded-full text-sm font-bold flex-shrink-0">1</span>
                      <span className="text-sm text-gray-700">Vérifiez votre téléphone mobile</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex items-center justify-center w-6 h-6 bg-blue-500 text-white rounded-full text-sm font-bold flex-shrink-0">2</span>
                      <span className="text-sm text-gray-700">Vous recevrez une notification Orange Money ou MTN</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex items-center justify-center w-6 h-6 bg-blue-500 text-white rounded-full text-sm font-bold flex-shrink-0">3</span>
                      <span className="text-sm text-gray-700">Entrez votre code PIN pour confirmer le paiement</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="flex items-center justify-center w-6 h-6 bg-blue-500 text-white rounded-full text-sm font-bold flex-shrink-0">4</span>
                      <span className="text-sm text-gray-700">Attendez la confirmation automatique</span>
                    </li>
                  </ol>
                </div>

                <div className="bg-gray-50 rounded-2xl p-6 mb-6">
                  <h3 className="font-semibold text-gray-700 mb-4">Détails du paiement</h3>
                  <div className="space-y-3">
                    {planName && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Plan</span>
                        <span className="font-bold text-gray-900">{planName}</span>
                      </div>
                    )}
                    {paymentDetails?.billingCycle && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Cycle de facturation</span>
                        <span className="font-medium text-gray-900">
                          {paymentDetails.billingCycle === 'monthly' ? 'Mensuel' : 'Annuel'}
                        </span>
                      </div>
                    )}
                    {paymentDetails?.amount && (
                      <div className="flex justify-between items-center py-3 border-t border-gray-200">
                        <span className="text-sm text-gray-600">Montant</span>
                        <span className="text-2xl font-black text-primary">
                          {parseFloat(paymentDetails.amount).toLocaleString('fr-FR')} GNF
                        </span>
                      </div>
                    )}
                    {paymentDetails?.transactionId && (
                      <div className="flex justify-between items-center pt-3 border-t border-gray-200">
                        <span className="text-sm text-gray-600">ID Transaction</span>
                        <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-1 rounded">
                          {paymentDetails.transactionId.substring(0, 20)}...
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-center gap-3 p-4 bg-orange-50 rounded-xl border border-orange-200">
                  <Loader className="animate-spin text-orange-600" size={20} />
                  <span className="text-sm font-medium text-orange-900">
                    En cours... {Math.floor(timeElapsed / 60)}:{(timeElapsed % 60).toString().padStart(2, '0')}
                  </span>
                </div>
              </div>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white px-8 py-12 text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full mb-4">
                  <CheckCircle size={40} strokeWidth={3} />
                </div>
                <h1 className="text-3xl font-black mb-2">Paiement Confirmé !</h1>
                <p className="text-white/90 text-lg">
                  Redirection en cours...
                </p>
              </div>
            </>
          )}

          {status === 'failed' && (
            <>
              <div className="bg-gradient-to-r from-red-500 to-pink-600 text-white px-8 py-12 text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full mb-4">
                  <XCircle size={40} strokeWidth={3} />
                </div>
                <h1 className="text-3xl font-black mb-2">Paiement Échoué</h1>
                <p className="text-white/90 text-lg">
                  Votre paiement n'a pas pu être traité
                </p>
              </div>

              <div className="p-8">
                <div className="bg-red-50 border border-red-200 rounded-xl p-6 mb-6">
                  <p className="text-sm text-red-900">
                    Le paiement a été rejeté. Cela peut être dû à un solde insuffisant, un code PIN incorrect ou une annulation de votre part.
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => window.location.href = '/tarifs'}
                    className="flex-1 bg-primary text-white px-6 py-3 rounded-xl hover:bg-primary/90 transition-all font-semibold"
                  >
                    Réessayer
                  </button>
                  <button
                    onClick={() => window.location.href = '/dashboard'}
                    className="flex-1 bg-gray-100 text-gray-700 px-6 py-3 rounded-xl hover:bg-gray-200 transition-all font-semibold"
                  >
                    Retour
                  </button>
                </div>
              </div>
            </>
          )}

          {status === 'timeout' && (
            <>
              <div className="bg-gradient-to-r from-orange-500 to-yellow-600 text-white px-8 py-12 text-center">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full mb-4">
                  <XCircle size={40} strokeWidth={3} />
                </div>
                <h1 className="text-3xl font-black mb-2">Délai Expiré</h1>
                <p className="text-white/90 text-lg">
                  Le délai de confirmation a expiré
                </p>
              </div>

              <div className="p-8">
                <div className="bg-orange-50 border border-orange-200 rounded-xl p-6 mb-6">
                  <p className="text-sm text-orange-900">
                    Vous n'avez pas confirmé le paiement dans le délai imparti (5 minutes). Veuillez réessayer.
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => window.location.href = '/tarifs'}
                    className="flex-1 bg-primary text-white px-6 py-3 rounded-xl hover:bg-primary/90 transition-all font-semibold"
                  >
                    Réessayer
                  </button>
                  <button
                    onClick={() => window.location.href = '/dashboard'}
                    className="flex-1 bg-gray-100 text-gray-700 px-6 py-3 rounded-xl hover:bg-gray-200 transition-all font-semibold"
                  >
                    Retour
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="text-center mt-6">
          <p className="text-sm text-gray-600">
            Besoin d'aide ? <a href="mailto:support@lengo360.com" className="text-primary hover:underline font-medium">Contactez le support</a>
          </p>
        </div>
      </div>
    </div>
  );
}
