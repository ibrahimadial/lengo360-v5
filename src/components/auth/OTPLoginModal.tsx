import React, { useState, useEffect } from 'react';
import { X, Mail, RefreshCw, Lock, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface OTPLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  onVerified: () => void;
}

export default function OTPLoginModal({ isOpen, onClose, email, onVerified }: OTPLoginModalProps) {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resending, setResending] = useState(false);
  const [timeLeft, setTimeLeft] = useState(120);
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      sendOTP();
    }
  }, [isOpen]);

  const sendOTP = async () => {
    try {
      setResending(true);
      setError('');

      const { data, error } = await supabase.functions.invoke('send-otp-email', {
        body: { email, type: 'login' }
      });

      // Si erreur HTTP de Supabase
      if (error) {
                throw new Error(error.message || 'Erreur de connexion au serveur');
      }

      // Vérifier si la fonction a retourné un succès
      if (data && !data.success) {
                throw new Error(data.error || 'Erreur lors de l\'envoi du code');
      }

      // Succès
            setTimeLeft(120);
      setCanResend(false);
    } catch (err: any) {
            setError(err.message || 'Erreur lors de l\'envoi du code');
    } finally {
      setResending(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) return;
    if (value && !/^\d$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      prevInput?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').slice(0, 6);
    if (!/^\d+$/.test(pastedData)) return;

    const newOtp = pastedData.split('').concat(Array(6 - pastedData.length).fill(''));
    setOtp(newOtp);

    if (pastedData.length === 6) {
      verifyOTP(pastedData);
    }
  };

  const verifyOTP = async (code?: string) => {
    try {
      setLoading(true);
      setError('');

      const otpCode = code || otp.join('');
      if (otpCode.length !== 6) {
        setError('Veuillez entrer les 6 chiffres');
        return;
      }

      const { data, error } = await supabase.rpc('verify_email_otp', {
        p_email: email,
        p_otp_code: otpCode,
        p_verification_type: 'login'
      });

      if (error) throw error;

      if (data) {
        onVerified();
      } else {
        setError('Code incorrect ou expiré');
        setOtp(['', '', '', '', '', '']);
        document.getElementById('otp-0')?.focus();
      }
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la vérification');
      setOtp(['', '', '', '', '', '']);
      document.getElementById('otp-0')?.focus();
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-100 p-2 rounded-lg">
              <Lock className="h-6 w-6 text-blue-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">Vérification OTP</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            disabled={loading}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-6">
          <div className="flex items-center space-x-2 text-sm text-gray-600 mb-4">
            <Mail className="h-4 w-4" />
            <p>
              Un code de vérification a été envoyé à <span className="font-semibold">{email}</span>
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-2">
              <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Entrez le code à 6 chiffres
            </label>
            <div className="flex space-x-2 justify-center" onPaste={handlePaste}>
              {otp.map((digit, index) => (
                <input
                  key={index}
                  id={`otp-${index}`}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className="w-12 h-14 text-center text-2xl font-bold border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all"
                  disabled={loading}
                  autoFocus={index === 0}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-sm">
            <div className="text-gray-600">
              {timeLeft > 0 ? (
                <span>Code valide pendant: <span className="font-semibold text-blue-600">{formatTime(timeLeft)}</span></span>
              ) : (
                <span className="text-red-600 font-semibold">Code expiré</span>
              )}
            </div>
            <button
              onClick={sendOTP}
              disabled={!canResend || resending}
              className={`flex items-center space-x-1 ${
                canResend && !resending
                  ? 'text-blue-600 hover:text-blue-700'
                  : 'text-gray-400 cursor-not-allowed'
              }`}
            >
              <RefreshCw className={`h-4 w-4 ${resending ? 'animate-spin' : ''}`} />
              <span>{resending ? 'Envoi...' : 'Renvoyer'}</span>
            </button>
          </div>
        </div>

        <div className="flex space-x-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Annuler
          </button>
          <button
            onClick={() => verifyOTP()}
            disabled={loading || otp.some(d => !d)}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Vérification...' : 'Vérifier'}
          </button>
        </div>
      </div>
    </div>
  );
}
