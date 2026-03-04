import { Building2, Users, Target, Award, TrendingUp, Heart, CheckCircle, Sparkles, Shield, Rocket, Zap } from 'lucide-react';
import Header from '../components/landing/Header';
import Footer from '../components/landing/Footer';
import TrackingScripts from '../components/analytics/TrackingScripts';
import { useSEO } from '../hooks/useSEO';

export default function About() {
  useSEO('/about');

  return (
    <div className="min-h-screen bg-white">
      <TrackingScripts />
      <Header />

      <main className="pt-20">
        {/* Hero Section - Compact */}
        <div className="bg-[#2362B0] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="text-center max-w-4xl mx-auto">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full mb-6">
                <Sparkles className="text-white" size={16} />
                <span className="text-sm font-semibold">À Propos de Nous</span>
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-5">
                Transformez Votre Entreprise<br />avec LENGO360
              </h1>
              <p className="text-lg md:text-xl text-blue-100 leading-relaxed">
                La solution complète de gestion d'entreprise pensée pour les entreprises africaines
              </p>
            </div>
          </div>
        </div>

        {/* Mission & Vision - Side by Side */}
        <div className="bg-gray-50 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl p-8 border-l-4 border-[#2362B0] shadow-sm hover:shadow-md transition-all">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 bg-[#2362B0] rounded-lg flex items-center justify-center flex-shrink-0">
                    <Target className="text-white" size={28} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-[#2362B0] mb-3">Notre Mission</h2>
                    <p className="text-gray-700 leading-relaxed">
                      Simplifier et automatiser la gestion quotidienne des entreprises africaines avec des outils modernes, accessibles et adaptés à leurs besoins spécifiques.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl p-8 border-l-4 border-[#2362B0] shadow-sm hover:shadow-md transition-all">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 bg-[#2362B0] rounded-lg flex items-center justify-center flex-shrink-0">
                    <Award className="text-white" size={28} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-[#2362B0] mb-3">Notre Vision</h2>
                    <p className="text-gray-700 leading-relaxed">
                      Être la plateforme numéro 1 de transformation digitale pour les entreprises en Afrique, en propulsant leur croissance et leur compétitivité.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Section - Compact */}
        <div className="bg-white py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {[
                { icon: Building2, value: '100%', label: 'Africain' },
                { icon: Users, value: '24/7', label: 'Support' },
                { icon: Shield, value: '100%', label: 'Sécurisé' },
                { icon: Rocket, value: '50+', label: 'Fonctionnalités' }
              ].map((stat, index) => (
                <div key={index} className="text-center p-6 bg-gray-50 rounded-xl hover:bg-[#2362B0] hover:text-white transition-all group">
                  <stat.icon className="mx-auto mb-3 text-[#2362B0] group-hover:text-white" size={32} />
                  <div className="text-3xl font-bold text-[#2362B0] group-hover:text-white mb-1">{stat.value}</div>
                  <div className="text-sm text-gray-600 group-hover:text-blue-100 font-medium">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Values Section - Compact Grid */}
        <div className="bg-gray-50 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
                Nos <span className="text-[#2362B0]">Valeurs</span>
              </h2>
              <p className="text-gray-600 max-w-2xl mx-auto">
                Les principes qui guident chacune de nos actions
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  icon: TrendingUp,
                  title: 'Innovation',
                  description: 'Solutions technologiques à la pointe adaptées au contexte africain'
                },
                {
                  icon: Users,
                  title: 'Proximité',
                  description: 'Support réactif et accompagnement personnalisé en français'
                },
                {
                  icon: Heart,
                  title: 'Excellence',
                  description: 'Qualité irréprochable dans nos produits et services'
                }
              ].map((value, index) => (
                <div
                  key={index}
                  className="bg-white rounded-xl p-6 shadow-sm hover:shadow-lg transition-all border border-gray-100 hover:border-[#2362B0]"
                >
                  <div className="w-12 h-12 bg-[#2362B0] rounded-lg flex items-center justify-center mb-4">
                    <value.icon className="text-white" size={24} />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{value.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{value.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Why Choose Us - Compact List */}
        <div className="bg-white py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-10">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
                  Pourquoi <span className="text-[#2362B0]">LENGO360</span> ?
                </h2>
              </div>

              <div className="grid md:grid-cols-2 gap-4 mb-8">
                {[
                  'Solution 100% adaptée au marché africain',
                  'Support client réactif en français',
                  'Prix accessibles et transparents',
                  'Mises à jour régulières gratuites',
                  'Sécurité des données garantie',
                  'Formation et accompagnement inclus'
                ].map((point, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 bg-gray-50 rounded-lg p-4 hover:bg-[#2362B0] hover:text-white transition-all group"
                  >
                    <CheckCircle className="text-[#2362B0] group-hover:text-white flex-shrink-0" size={20} />
                    <span className="font-medium text-gray-700 group-hover:text-white">{point}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
                <a
                  href="/tarifs"
                  className="px-8 py-3 bg-[#2362B0] text-white font-bold rounded-lg hover:bg-[#1d4f8f] transition-all text-center shadow-md hover:shadow-lg"
                >
                  Voir nos Offres
                </a>
                <a
                  href="/contact"
                  className="px-8 py-3 bg-white border-2 border-[#2362B0] text-[#2362B0] font-bold rounded-lg hover:bg-gray-50 transition-all text-center"
                >
                  Nous Contacter
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Footer CTA - Compact */}
        <div className="bg-[#2362B0] text-white py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <Zap className="mx-auto mb-4 text-white" size={48} />
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Prêt à Transformer Votre Entreprise ?
            </h2>
            <p className="text-lg text-blue-100 mb-6 max-w-2xl mx-auto">
              Rejoignez des centaines d'entreprises qui ont déjà fait le choix de l'excellence
            </p>
            <a
              href="/register"
              className="inline-block px-8 py-3 bg-white text-[#2362B0] font-bold rounded-lg hover:bg-gray-100 transition-all shadow-lg"
            >
              Commencer Gratuitement
            </a>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
