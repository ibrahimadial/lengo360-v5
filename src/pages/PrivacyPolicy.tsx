import { ArrowLeft, Shield, Building2, Database, Target, Scale, Share2, Globe, Clock, UserCheck, Lock, Cookie, Users, RefreshCw, Mail, Phone, MapPin, Eye, UserX, FileText, CheckCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import Header from '../components/landing/Header';
import Footer from '../components/landing/Footer';
import TrackingScripts from '../components/analytics/TrackingScripts';

export default function PrivacyPolicy() {
  const [activeSection, setActiveSection] = useState('');

  useEffect(() => {
    const handleScroll = () => {
      const sections = document.querySelectorAll('section[id]');
      let current = '';

      sections.forEach((section) => {
        const sectionTop = section.offsetTop;
        const sectionHeight = section.clientHeight;
        if (window.scrollY >= sectionTop - 100) {
          current = section.getAttribute('id') || '';
        }
      });

      setActiveSection(current);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      const offset = 100;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.scrollY - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
  };

  const sections = [
    { id: 'responsable', title: 'Responsable du traitement', icon: Building2 },
    { id: 'donnees', title: 'Données collectées', icon: Database },
    { id: 'finalites', title: 'Finalités du traitement', icon: Target },
    { id: 'base', title: 'Base légale', icon: Scale },
    { id: 'partage', title: 'Partage des données', icon: Share2 },
    { id: 'transfert', title: 'Transferts internationaux', icon: Globe },
    { id: 'conservation', title: 'Durée de conservation', icon: Clock },
    { id: 'droits', title: 'Vos droits', icon: UserCheck },
    { id: 'securite', title: 'Sécurité des données', icon: Lock },
    { id: 'cookies', title: 'Cookies', icon: Cookie },
    { id: 'mineurs', title: 'Données des mineurs', icon: Users },
    { id: 'modifications', title: 'Modifications', icon: RefreshCw },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50">
      <TrackingScripts />
      <Header />

      <div className="pt-32 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header Section */}
          <div className="text-center mb-16 animate-fade-in">
            <button
              onClick={() => window.history.back()}
              className="inline-flex items-center gap-2 text-gray-600 hover:text-[#2362B0] transition-colors mb-8 group"
            >
              <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
              <span className="font-medium">Retour</span>
            </button>

            <div className="inline-flex items-center gap-3 bg-[#2362B0]/10 text-[#2362B0] px-6 py-3 rounded-full mb-6">
              <Shield className="w-5 h-5" />
              <span className="font-semibold text-sm uppercase tracking-wide">Protection des données</span>
            </div>

            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
              Politique de <span className="text-[#2362B0]">Confidentialité</span>
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
              Comment nous collectons, utilisons et protégeons vos données personnelles
            </p>

            {/* Introduction card */}
            <div className="max-w-4xl mx-auto bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6 text-left">
              <p className="text-gray-700 leading-relaxed mb-4">
                Chez <strong className="text-[#2362B0]">Lengo 360</strong>, nous accordons une grande importance à la protection de vos données personnelles.
                Cette politique de confidentialité explique comment nous collectons, utilisons, partageons et
                protégeons vos informations lorsque vous utilisez notre plateforme.
              </p>
              <p className="text-gray-700 leading-relaxed">
                En utilisant Lengo 360, vous acceptez les pratiques décrites dans cette politique. Si vous n'êtes
                pas d'accord avec ces pratiques, veuillez ne pas utiliser notre plateforme.
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-4 gap-8">
            {/* Sidebar Navigation - Hidden on mobile */}
            <div className="hidden lg:block">
              <div className="sticky top-24 bg-white rounded-2xl shadow-lg border border-gray-100 p-6 max-h-[calc(100vh-8rem)] overflow-y-auto">
                <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <div className="w-2 h-2 bg-[#2362B0] rounded-full"></div>
                  Navigation rapide
                </h3>
                <nav className="space-y-2">
                  {sections.map((section) => {
                    const Icon = section.icon;
                    return (
                      <button
                        key={section.id}
                        onClick={() => scrollToSection(section.id)}
                        className={`w-full text-left px-4 py-3 rounded-xl transition-all flex items-center gap-3 group ${
                          activeSection === section.id
                            ? 'bg-[#2362B0] text-white shadow-md'
                            : 'text-gray-600 hover:bg-gray-50 hover:text-[#2362B0]'
                        }`}
                      >
                        <Icon size={18} className={activeSection === section.id ? '' : 'group-hover:scale-110 transition-transform'} />
                        <span className="text-sm font-medium leading-tight">{section.title}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-3 space-y-6">
              {/* Section 1: Responsable */}
              <section id="responsable" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-[#2362B0] to-blue-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <Building2 className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Responsable du traitement des données</h2>
                    <p className="text-gray-500 mt-1">Qui est responsable de vos données</p>
                  </div>
                </div>
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100">
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-semibold text-[#2362B0] mb-2">Entreprise</p>
                      <p className="font-bold text-gray-900 text-lg">EASY LINK GUINEA</p>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-4 pt-4 border-t border-blue-200">
                      <div className="flex items-start gap-2">
                        <MapPin size={18} className="text-[#2362B0] flex-shrink-0 mt-1" />
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Adresse</p>
                          <p className="text-sm font-medium text-gray-900">Conakry, Guinée</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Mail size={18} className="text-[#2362B0] flex-shrink-0 mt-1" />
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Email</p>
                          <a href="mailto:privacy@lengo360.com" className="text-sm font-medium text-[#2362B0] hover:underline">
                            privacy@lengo360.com
                          </a>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Phone size={18} className="text-[#2362B0] flex-shrink-0 mt-1" />
                        <div>
                          <p className="text-xs text-gray-600 mb-1">Téléphone</p>
                          <p className="text-sm font-medium text-gray-900">+224 626 30 39 13</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Section 2: Données collectées */}
              <section id="donnees" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <Database className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Données collectées</h2>
                    <p className="text-gray-500 mt-1">Quelles informations nous collectons</p>
                  </div>
                </div>
                <div className="space-y-5">
                  <div className="bg-purple-50 rounded-xl p-5 border border-purple-100">
                    <h3 className="text-lg font-bold text-purple-900 mb-3 flex items-center gap-2">
                      <CheckCircle size={18} />
                      Données d'identification
                    </h3>
                    <ul className="space-y-2 text-gray-700">
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
                        <span>Nom et prénom</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
                        <span>Adresse email</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
                        <span>Numéro de téléphone</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
                        <span>Informations sur l'entreprise (nom, adresse, SIRET/NIF, secteur d'activité)</span>
                      </li>
                    </ul>
                  </div>

                  <div className="bg-pink-50 rounded-xl p-5 border border-pink-100">
                    <h3 className="text-lg font-bold text-pink-900 mb-3 flex items-center gap-2">
                      <Eye size={18} />
                      Données de connexion
                    </h3>
                    <ul className="space-y-2 text-gray-700">
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-pink-500 rounded-full mt-2 flex-shrink-0"></div>
                        <span>Adresse IP</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-pink-500 rounded-full mt-2 flex-shrink-0"></div>
                        <span>Type de navigateur et appareil</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-pink-500 rounded-full mt-2 flex-shrink-0"></div>
                        <span>Dates et heures de connexion</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 bg-pink-500 rounded-full mt-2 flex-shrink-0"></div>
                        <span>Pages consultées</span>
                      </li>
                    </ul>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="bg-blue-50 rounded-xl p-5 border border-blue-100">
                      <h3 className="text-lg font-bold text-blue-900 mb-3 flex items-center gap-2">
                        <FileText size={18} />
                        Données d'utilisation
                      </h3>
                      <ul className="space-y-2 text-sm text-gray-700">
                        <li className="flex items-start gap-2">
                          <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                          <span>Clients et prospects</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                          <span>Factures, devis, commandes</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                          <span>Données comptables</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                          <span>Documents téléchargés</span>
                        </li>
                      </ul>
                    </div>

                    <div className="bg-green-50 rounded-xl p-5 border border-green-100">
                      <h3 className="text-lg font-bold text-green-900 mb-3 flex items-center gap-2">
                        <Lock size={18} />
                        Données de paiement
                      </h3>
                      <ul className="space-y-2 text-sm text-gray-700">
                        <li className="flex items-start gap-2">
                          <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-1.5 flex-shrink-0"></div>
                          <span>Informations de facturation</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-1.5 flex-shrink-0"></div>
                          <span>Historique des transactions</span>
                        </li>
                        <li className="text-xs text-green-700 italic mt-2">
                          Note : Les données bancaires sont traitées par nos prestataires de paiement sécurisés
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </section>

              {/* Section 3: Finalités */}
              <section id="finalites" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <Target className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Finalités du traitement</h2>
                    <p className="text-gray-500 mt-1">Pourquoi nous utilisons vos données</p>
                  </div>
                </div>
                <div className="space-y-3">
                  {[
                    { title: 'Fourniture du service', desc: 'Création et gestion de votre compte, accès aux fonctionnalités', color: 'blue' },
                    { title: 'Gestion de la relation client', desc: 'Support technique, réponses à vos demandes, mises à jour', color: 'purple' },
                    { title: 'Facturation et paiement', desc: 'Traitement des abonnements et paiements', color: 'green' },
                    { title: 'Amélioration du service', desc: 'Analyse de l\'utilisation pour améliorer nos fonctionnalités', color: 'pink' },
                    { title: 'Sécurité', desc: 'Protection contre la fraude et les accès non autorisés', color: 'red' },
                    { title: 'Obligations légales', desc: 'Conformité avec les réglementations fiscales et comptables', color: 'indigo' },
                    { title: 'Marketing', desc: 'Envoi d\'informations sur nos services (avec votre consentement)', color: 'amber' },
                  ].map((item, index) => (
                    <div key={index} className={`bg-${item.color}-50 border-l-4 border-${item.color}-500 p-4 rounded-r-xl`}>
                      <h4 className={`font-bold text-${item.color}-900 mb-1`}>{item.title}</h4>
                      <p className="text-sm text-gray-700">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Section 4: Base légale */}
              <section id="base" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <Scale className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Base légale du traitement</h2>
                    <p className="text-gray-500 mt-1">Fondement juridique</p>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-5 border border-indigo-200">
                    <div className="w-10 h-10 bg-indigo-500 rounded-lg flex items-center justify-center mb-3">
                      <FileText className="text-white" size={20} />
                    </div>
                    <h4 className="font-bold text-indigo-900 mb-2">Exécution du contrat</h4>
                    <p className="text-sm text-gray-700">Pour fournir les services que vous avez souscrits</p>
                  </div>
                  <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-5 border border-blue-200">
                    <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center mb-3">
                      <Scale className="text-white" size={20} />
                    </div>
                    <h4 className="font-bold text-blue-900 mb-2">Obligation légale</h4>
                    <p className="text-sm text-gray-700">Pour respecter nos obligations fiscales et comptables</p>
                  </div>
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-5 border border-green-200">
                    <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center mb-3">
                      <CheckCircle className="text-white" size={20} />
                    </div>
                    <h4 className="font-bold text-green-900 mb-2">Consentement</h4>
                    <p className="text-sm text-gray-700">Pour les communications marketing (révocable à tout moment)</p>
                  </div>
                  <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-5 border border-purple-200">
                    <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center mb-3">
                      <Target className="text-white" size={20} />
                    </div>
                    <h4 className="font-bold text-purple-900 mb-2">Intérêt légitime</h4>
                    <p className="text-sm text-gray-700">Pour améliorer nos services et assurer la sécurité</p>
                  </div>
                </div>
              </section>

              {/* Section 5: Partage des données */}
              <section id="partage" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <Share2 className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Partage des données</h2>
                    <p className="text-gray-500 mt-1">Avec qui nous partageons vos données</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="bg-red-50 border-l-4 border-red-500 p-5 rounded-r-xl">
                    <p className="font-bold text-red-900 mb-2">Nous ne vendons JAMAIS vos données personnelles</p>
                  </div>
                  <div className="space-y-3">
                    <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-r-xl">
                      <h4 className="font-bold text-green-900 mb-1">Prestataires de services</h4>
                      <p className="text-sm text-gray-700">Hébergement (DigitalOcean), paiement, envoi d'emails et SMS</p>
                    </div>
                    <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-r-xl">
                      <h4 className="font-bold text-blue-900 mb-1">Partenaires commerciaux</h4>
                      <p className="text-sm text-gray-700">Uniquement si vous utilisez nos fonctionnalités de mise en relation</p>
                    </div>
                    <div className="bg-purple-50 border-l-4 border-purple-500 p-4 rounded-r-xl">
                      <h4 className="font-bold text-purple-900 mb-1">Autorités compétentes</h4>
                      <p className="text-sm text-gray-700">En cas d'obligation légale ou de demande judiciaire</p>
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-sm text-gray-700">
                    Tous nos prestataires sont tenus par des obligations contractuelles strictes de confidentialité et
                    ne peuvent utiliser vos données qu'aux fins pour lesquelles nous les leur communiquons.
                  </div>
                </div>
              </section>

              {/* Section 6: Transfert */}
              <section id="transfert" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <Globe className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Transfert de données hors de la Guinée</h2>
                    <p className="text-gray-500 mt-1">Protection internationale de vos données</p>
                  </div>
                </div>
                <div className="bg-gradient-to-br from-cyan-50 to-blue-50 rounded-xl p-6 border border-cyan-200">
                  <p className="text-gray-700 leading-relaxed">
                    Certains de nos prestataires (notamment DigitalOcean pour l'hébergement) sont situés en dehors de la Guinée.
                    Nous veillons à ce que ces transferts soient encadrés par des <strong className="text-cyan-700">garanties appropriées</strong> (clauses contractuelles
                    types, certifications) pour assurer un niveau de protection adéquat de vos données.
                  </p>
                </div>
              </section>

              {/* Section 7: Conservation */}
              <section id="conservation" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-pink-500 to-rose-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <Clock className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Durée de conservation</h2>
                    <p className="text-gray-500 mt-1">Combien de temps nous gardons vos données</p>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="bg-pink-50 rounded-xl p-5 border border-pink-200">
                    <Clock className="text-pink-600 mb-3" size={24} />
                    <h4 className="font-bold text-pink-900 mb-2">Données de compte</h4>
                    <p className="text-sm text-gray-700">Tant que votre compte est actif, puis 3 ans après la résiliation</p>
                  </div>
                  <div className="bg-purple-50 rounded-xl p-5 border border-purple-200">
                    <Clock className="text-purple-600 mb-3" size={24} />
                    <h4 className="font-bold text-purple-900 mb-2">Données de facturation</h4>
                    <p className="text-sm text-gray-700">10 ans conformément aux obligations légales</p>
                  </div>
                  <div className="bg-blue-50 rounded-xl p-5 border border-blue-200">
                    <Clock className="text-blue-600 mb-3" size={24} />
                    <h4 className="font-bold text-blue-900 mb-2">Données de connexion</h4>
                    <p className="text-sm text-gray-700">12 mois maximum</p>
                  </div>
                  <div className="bg-amber-50 rounded-xl p-5 border border-amber-200">
                    <Clock className="text-amber-600 mb-3" size={24} />
                    <h4 className="font-bold text-amber-900 mb-2">Données marketing</h4>
                    <p className="text-sm text-gray-700">3 ans à compter de votre dernier contact ou retrait du consentement</p>
                  </div>
                </div>
                <div className="mt-4 bg-gray-50 rounded-xl p-4 border border-gray-200 text-sm text-gray-700">
                  Au-delà de ces durées, vos données sont supprimées ou anonymisées, sauf si leur conservation est
                  nécessaire pour des raisons légales ou contentieuses.
                </div>
              </section>

              {/* Section 8: Vos droits */}
              <section id="droits" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-green-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <UserCheck className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Vos droits</h2>
                    <p className="text-gray-500 mt-1">Conformément au RGPD</p>
                  </div>
                </div>
                <div className="space-y-3">
                  {[
                    { icon: Eye, title: 'Droit d\'accès', desc: 'Obtenir une copie de vos données personnelles', color: 'blue' },
                    { icon: FileText, title: 'Droit de rectification', desc: 'Corriger les données inexactes ou incomplètes', color: 'purple' },
                    { icon: UserX, title: 'Droit à l\'effacement', desc: 'Demander la suppression de vos données dans certains cas', color: 'red' },
                    { icon: Lock, title: 'Droit à la limitation', desc: 'Limiter le traitement de vos données dans certaines situations', color: 'amber' },
                    { icon: Database, title: 'Droit à la portabilité', desc: 'Récupérer vos données dans un format structuré', color: 'green' },
                    { icon: Shield, title: 'Droit d\'opposition', desc: 'Vous opposer au traitement de vos données pour des raisons légitimes', color: 'pink' },
                    { icon: RefreshCw, title: 'Droit de retirer votre consentement', desc: 'À tout moment pour les traitements basés sur le consentement', color: 'indigo' },
                  ].map((right, index) => {
                    const Icon = right.icon;
                    return (
                      <div key={index} className={`bg-${right.color}-50 rounded-xl p-4 border border-${right.color}-200 flex items-start gap-3`}>
                        <div className={`w-10 h-10 bg-${right.color}-500 rounded-lg flex items-center justify-center flex-shrink-0`}>
                          <Icon className="text-white" size={18} />
                        </div>
                        <div>
                          <h4 className={`font-bold text-${right.color}-900 mb-1`}>{right.title}</h4>
                          <p className="text-sm text-gray-700">{right.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-6 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6 border border-green-200">
                  <h4 className="font-bold text-green-900 mb-3 flex items-center gap-2">
                    <Mail size={20} />
                    Pour exercer ces droits
                  </h4>
                  <p className="text-gray-700 mb-4">
                    Contactez-nous à : <a href="mailto:privacy@lengo360.com" className="text-green-600 hover:text-green-700 font-semibold hover:underline">privacy@lengo360.com</a>
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4 text-sm">
                    <div className="flex-1 bg-white/50 rounded-lg p-3">
                      <p className="text-green-900"><strong>Délai de réponse :</strong> 1 mois (peut être prolongé de 2 mois si demande complexe)</p>
                    </div>
                    <div className="flex-1 bg-white/50 rounded-lg p-3">
                      <p className="text-green-900"><strong>Réclamation :</strong> Vous pouvez saisir l'autorité de protection des données</p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Section 9: Sécurité */}
              <section id="securite" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-rose-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <Lock className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Sécurité des données</h2>
                    <p className="text-gray-500 mt-1">Comment nous protégeons vos données</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <p className="text-gray-700 leading-relaxed">
                    Nous mettons en œuvre des mesures techniques et organisationnelles appropriées pour protéger vos
                    données contre la perte, l'utilisation abusive, l'accès non autorisé, la divulgation, l'altération
                    ou la destruction :
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {[
                      { text: 'Chiffrement des données en transit (HTTPS/SSL) et au repos', color: 'blue' },
                      { text: 'Authentification forte et gestion des accès', color: 'purple' },
                      { text: 'Sauvegardes régulières', color: 'green' },
                      { text: 'Surveillance et détection des incidents', color: 'amber' },
                      { text: 'Formation de nos équipes', color: 'pink' },
                    ].map((item, index) => (
                      <div key={index} className={`bg-${item.color}-50 border-l-4 border-${item.color}-500 p-3 rounded-r-lg flex items-center gap-3`}>
                        <CheckCircle className={`text-${item.color}-600 flex-shrink-0`} size={18} />
                        <span className="text-sm text-gray-700">{item.text}</span>
                      </div>
                    ))}
                  </div>
                  <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl">
                    <p className="text-sm text-amber-900">
                      <strong>Note importante :</strong> Aucune transmission de données sur Internet ne peut être garantie comme totalement sécurisée.
                      Vous reconnaissez et acceptez que toute transmission de données se fait à vos propres risques.
                    </p>
                  </div>
                </div>
              </section>

              {/* Section 10: Cookies */}
              <section id="cookies" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-yellow-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <Cookie className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Cookies et technologies similaires</h2>
                    <p className="text-gray-500 mt-1">Utilisation des cookies sur notre site</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="bg-red-50 rounded-xl p-5 border border-red-200">
                      <div className="w-10 h-10 bg-red-500 rounded-lg flex items-center justify-center mb-3">
                        <Lock className="text-white" size={20} />
                      </div>
                      <h4 className="font-bold text-red-900 mb-2">Cookies essentiels</h4>
                      <p className="text-sm text-gray-700">Nécessaires au fonctionnement (authentification, sécurité)</p>
                    </div>
                    <div className="bg-blue-50 rounded-xl p-5 border border-blue-200">
                      <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center mb-3">
                        <Target className="text-white" size={20} />
                      </div>
                      <h4 className="font-bold text-blue-900 mb-2">Cookies de performance</h4>
                      <p className="text-sm text-gray-700">Pour analyser l'utilisation et améliorer nos services</p>
                    </div>
                    <div className="bg-purple-50 rounded-xl p-5 border border-purple-200">
                      <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center mb-3">
                        <CheckCircle className="text-white" size={20} />
                      </div>
                      <h4 className="font-bold text-purple-900 mb-2">Cookies fonctionnels</h4>
                      <p className="text-sm text-gray-700">Pour mémoriser vos préférences</p>
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-sm text-gray-700">
                    Vous pouvez gérer vos préférences de cookies via les paramètres de votre navigateur. Notez que la
                    désactivation de certains cookies peut affecter le fonctionnement de la plateforme.
                  </div>
                </div>
              </section>

              {/* Section 11: Mineurs */}
              <section id="mineurs" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <Users className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Données des mineurs</h2>
                    <p className="text-gray-500 mt-1">Protection des personnes mineures</p>
                  </div>
                </div>
                <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-xl p-6 border border-orange-200">
                  <p className="text-gray-700 leading-relaxed">
                    Notre service est destiné aux <strong className="text-orange-700">professionnels et entreprises</strong>. Nous ne collectons pas sciemment de
                    données personnelles de personnes de moins de 18 ans. Si vous pensez que nous avons collecté par
                    erreur des données d'un mineur, veuillez nous contacter immédiatement.
                  </p>
                </div>
              </section>

              {/* Section 12: Modifications */}
              <section id="modifications" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-teal-500 to-cyan-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <RefreshCw className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Modifications de la politique</h2>
                    <p className="text-gray-500 mt-1">Évolution de cette politique</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="bg-teal-50 border-l-4 border-teal-500 p-5 rounded-r-xl">
                    <p className="text-gray-700 leading-relaxed">
                      Nous nous réservons le droit de modifier cette politique de confidentialité à tout moment. Toute
                      modification sera publiée sur cette page avec une date de mise à jour révisée.
                    </p>
                  </div>
                  <div className="bg-cyan-50 border-l-4 border-cyan-500 p-5 rounded-r-xl">
                    <p className="text-gray-700 leading-relaxed">
                      Si les modifications sont importantes, nous vous en informerons par <strong className="text-cyan-700">email</strong> ou via une <strong className="text-cyan-700">notification
                      sur la plateforme</strong>. Nous vous encourageons à consulter régulièrement cette page pour rester informé
                      de nos pratiques en matière de protection des données.
                    </p>
                  </div>
                </div>
              </section>

              {/* Contact Card */}
              <div className="bg-gradient-to-br from-[#2362B0] to-blue-700 rounded-2xl shadow-xl p-6 md:p-8 text-white">
                <h3 className="text-2xl font-bold mb-4 flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                    <Mail size={20} />
                  </div>
                  Contactez-nous
                </h3>
                <p className="text-blue-100 mb-6">Pour toute question concernant cette politique de confidentialité ou le traitement de vos données personnelles :</p>
                <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                    <Mail size={20} className="mb-2 text-blue-200" />
                    <p className="text-xs text-blue-200 mb-1">Email</p>
                    <a href="mailto:privacy@lengo360.com" className="font-semibold hover:underline">
                      privacy@lengo360.com
                    </a>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                    <Phone size={20} className="mb-2 text-blue-200" />
                    <p className="text-xs text-blue-200 mb-1">Téléphone</p>
                    <p className="font-semibold">+224 626 30 39 13</p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 sm:col-span-2 md:col-span-1">
                    <MapPin size={20} className="mb-2 text-blue-200" />
                    <p className="text-xs text-blue-200 mb-1">Adresse</p>
                    <p className="font-semibold">Conakry, Guinée</p>
                  </div>
                </div>
              </div>

              {/* Last Update */}
              <div className="text-center py-6">
                <p className="text-sm text-gray-500 bg-gray-50 inline-block px-6 py-3 rounded-full border border-gray-200">
                  Dernière mise à jour : {new Date().toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
