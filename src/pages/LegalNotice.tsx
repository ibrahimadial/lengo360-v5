import { ArrowLeft, Building2, Server, Copyright, Shield, Cookie, AlertTriangle, Link2, Scale, Mail, Phone, MapPin } from 'lucide-react';
import { useState, useEffect } from 'react';
import Header from '../components/landing/Header';
import Footer from '../components/landing/Footer';
import TrackingScripts from '../components/analytics/TrackingScripts';

export default function LegalNotice() {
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
    { id: 'editeur', title: 'Éditeur du site', icon: Building2 },
    { id: 'hebergement', title: 'Hébergement', icon: Server },
    { id: 'propriete', title: 'Propriété intellectuelle', icon: Copyright },
    { id: 'donnees', title: 'Données personnelles', icon: Shield },
    { id: 'cookies', title: 'Cookies', icon: Cookie },
    { id: 'responsabilite', title: 'Limitation de responsabilité', icon: AlertTriangle },
    { id: 'liens', title: 'Liens hypertextes', icon: Link2 },
    { id: 'droit', title: 'Droit applicable', icon: Scale },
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
              <Scale className="w-5 h-5" />
              <span className="font-semibold text-sm uppercase tracking-wide">Informations légales</span>
            </div>

            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
              Mentions <span className="text-[#2362B0]">Légales</span>
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Informations légales et réglementaires concernant Lengo 360
            </p>
          </div>

          <div className="grid lg:grid-cols-4 gap-8">
            {/* Sidebar Navigation - Hidden on mobile */}
            <div className="hidden lg:block">
              <div className="sticky top-24 bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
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
                        <span className="text-sm font-medium">{section.title}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-3 space-y-6">
              {/* Section 1: Éditeur */}
              <section id="editeur" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-[#2362B0] to-blue-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <Building2 className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Éditeur du site</h2>
                    <p className="text-gray-500 mt-1">Informations sur l'entreprise</p>
                  </div>
                </div>
                <div className="space-y-4 text-gray-700 leading-relaxed">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100">
                      <p className="text-sm font-semibold text-[#2362B0] mb-2">Raison sociale</p>
                      <p className="font-bold text-gray-900">EASY LINK GUINEA</p>
                    </div>
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100">
                      <p className="text-sm font-semibold text-[#2362B0] mb-2">Forme juridique</p>
                      <p className="font-bold text-gray-900">SARL</p>
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-5 border border-gray-200">
                    <p className="text-sm font-semibold text-gray-600 mb-3">Coordonnées</p>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <MapPin size={18} className="text-[#2362B0]" />
                        <span>Conakry, Guinée</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Mail size={18} className="text-[#2362B0]" />
                        <a href="mailto:contact@lengo360.com" className="text-[#2362B0] hover:underline">contact@lengo360.com</a>
                      </div>
                      <div className="flex items-center gap-3">
                        <Phone size={18} className="text-[#2362B0]" />
                        <span>+224 626 30 39 13</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-sm bg-blue-50 border-l-4 border-[#2362B0] p-4 rounded-r-lg">
                    <strong className="text-[#2362B0]">Directeur de la publication :</strong> Représentant légal de EASY LINK GUINEA
                  </p>
                </div>
              </section>

              {/* Section 2: Hébergement */}
              <section id="hebergement" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <Server className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Hébergement</h2>
                    <p className="text-gray-500 mt-1">Infrastructure et hébergement du site</p>
                  </div>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-6 border border-purple-100">
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm font-semibold text-purple-600 mb-1">Hébergeur</p>
                      <p className="font-bold text-gray-900">DigitalOcean, LLC</p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-purple-600 mb-1">Adresse</p>
                      <p className="text-gray-700">101 Avenue of the Americas, 10th Floor, New York, NY 10013, USA</p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-purple-600 mb-1">Site web</p>
                      <a href="https://www.digitalocean.com" target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:text-purple-700 hover:underline font-medium inline-flex items-center gap-1">
                        https://www.digitalocean.com
                        <Link2 size={14} />
                      </a>
                    </div>
                  </div>
                </div>
              </section>

              {/* Section 3: Propriété intellectuelle */}
              <section id="propriete" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <Copyright className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Propriété intellectuelle</h2>
                    <p className="text-gray-500 mt-1">Protection des contenus et marques</p>
                  </div>
                </div>
                <div className="space-y-4 text-gray-700 leading-relaxed">
                  <div className="bg-amber-50 border-l-4 border-amber-500 p-5 rounded-r-xl">
                    <p>
                      L'ensemble des contenus présents sur le site <strong className="text-amber-700">Lengo 360</strong> (textes, images, logos, graphismes, vidéos, etc.)
                      est la propriété exclusive de EASY LINK GUINEA ou de ses partenaires et est protégé par les lois
                      relatives à la propriété intellectuelle.
                    </p>
                  </div>
                  <div className="bg-orange-50 border-l-4 border-orange-500 p-5 rounded-r-xl">
                    <p>
                      <strong className="text-orange-700">Reproduction interdite :</strong> Toute reproduction, représentation, modification, publication, adaptation totale ou partielle des
                      éléments du site, quel que soit le moyen ou le procédé utilisé, est interdite sans l'autorisation
                      écrite préalable de EASY LINK GUINEA.
                    </p>
                  </div>
                  <div className="bg-red-50 border-l-4 border-red-500 p-5 rounded-r-xl">
                    <p>
                      <strong className="text-red-700">Marque déposée :</strong> La marque "Lengo 360" et le logo associé sont des marques déposées appartenant à EASY LINK GUINEA.
                      Toute reproduction ou utilisation non autorisée de ces marques est strictement interdite.
                    </p>
                  </div>
                </div>
              </section>

              {/* Section 4: Données personnelles */}
              <section id="donnees" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <Shield className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Données personnelles</h2>
                    <p className="text-gray-500 mt-1">Vos droits RGPD</p>
                  </div>
                </div>
                <div className="space-y-4 text-gray-700 leading-relaxed">
                  <div className="bg-green-50 rounded-xl p-5 border border-green-200">
                    <p>
                      Conformément au <strong className="text-green-700">Règlement Général sur la Protection des Données (RGPD)</strong> et aux lois applicables en
                      matière de protection des données personnelles, vous disposez d'un droit d'accès, de rectification,
                      de suppression et d'opposition aux données vous concernant.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-4 border border-green-100">
                      <Mail className="text-green-600 mb-2" size={20} />
                      <p className="text-sm text-gray-600 mb-1">Contactez-nous</p>
                      <a href="mailto:privacy@lengo360.com" className="text-green-600 hover:text-green-700 font-semibold hover:underline">
                        privacy@lengo360.com
                      </a>
                    </div>
                    <div className="flex-1 bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-4 border border-blue-100">
                      <Link2 className="text-blue-600 mb-2" size={20} />
                      <p className="text-sm text-gray-600 mb-1">Plus d'informations</p>
                      <a href="/privacy-policy" className="text-blue-600 hover:text-blue-700 font-semibold hover:underline">
                        Politique de confidentialité
                      </a>
                    </div>
                  </div>
                </div>
              </section>

              {/* Section 5: Cookies */}
              <section id="cookies" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-pink-500 to-rose-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <Cookie className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Cookies</h2>
                    <p className="text-gray-500 mt-1">Utilisation des cookies</p>
                  </div>
                </div>
                <div className="space-y-4 text-gray-700 leading-relaxed">
                  <div className="bg-pink-50 border-l-4 border-pink-500 p-5 rounded-r-xl">
                    <p>
                      Le site <strong className="text-pink-700">Lengo 360</strong> utilise des cookies pour améliorer l'expérience utilisateur et analyser le trafic.
                      En poursuivant votre navigation sur ce site, vous acceptez l'utilisation de cookies.
                    </p>
                  </div>
                  <div className="bg-rose-50 border-l-4 border-rose-500 p-5 rounded-r-xl">
                    <p>
                      <strong className="text-rose-700">Gestion des cookies :</strong> Vous pouvez à tout moment désactiver les cookies depuis les paramètres de votre navigateur.
                      Cependant, certaines fonctionnalités du site peuvent être limitées.
                    </p>
                  </div>
                </div>
              </section>

              {/* Section 6: Limitation de responsabilité */}
              <section id="responsabilite" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-amber-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <AlertTriangle className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Limitation de responsabilité</h2>
                    <p className="text-gray-500 mt-1">Conditions et limites</p>
                  </div>
                </div>
                <div className="space-y-4 text-gray-700 leading-relaxed">
                  <div className="bg-yellow-50 border-l-4 border-yellow-500 p-5 rounded-r-xl">
                    <p>
                      EASY LINK GUINEA s'efforce d'assurer l'exactitude et la mise à jour des informations diffusées sur
                      le site Lengo 360. Toutefois, elle ne peut garantir l'exactitude, la précision ou l'exhaustivité
                      des informations mises à disposition.
                    </p>
                  </div>
                  <div className="bg-amber-50 border-l-4 border-amber-500 p-5 rounded-r-xl">
                    <p>
                      EASY LINK GUINEA ne saurait être tenue responsable des erreurs, d'une absence de disponibilité des
                      informations ou de tout dommage résultant de l'utilisation ou de l'impossibilité d'utiliser le site.
                    </p>
                  </div>
                  <div className="bg-orange-50 border-l-4 border-orange-500 p-5 rounded-r-xl">
                    <p>
                      <strong className="text-orange-700">Responsabilité de l'utilisateur :</strong> L'utilisateur est seul responsable de l'utilisation qu'il fait des informations et contenus présents
                      sur le site.
                    </p>
                  </div>
                </div>
              </section>

              {/* Section 7: Liens hypertextes */}
              <section id="liens" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <Link2 className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Liens hypertextes</h2>
                    <p className="text-gray-500 mt-1">Politique des liens externes</p>
                  </div>
                </div>
                <div className="space-y-4 text-gray-700 leading-relaxed">
                  <div className="bg-cyan-50 border-l-4 border-cyan-500 p-5 rounded-r-xl">
                    <p>
                      Le site Lengo 360 peut contenir des liens hypertextes vers d'autres sites internet. EASY LINK GUINEA
                      n'exerce aucun contrôle sur ces sites et décline toute responsabilité quant à leur contenu.
                    </p>
                  </div>
                  <div className="bg-blue-50 border-l-4 border-blue-500 p-5 rounded-r-xl">
                    <p>
                      <strong className="text-blue-700">Autorisation requise :</strong> La création de liens hypertextes vers le site Lengo 360 nécessite l'autorisation préalable écrite
                      de EASY LINK GUINEA.
                    </p>
                  </div>
                </div>
              </section>

              {/* Section 8: Droit applicable */}
              <section id="droit" className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 md:p-8 hover:shadow-xl transition-shadow scroll-mt-24">
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                    <Scale className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Droit applicable et juridiction</h2>
                    <p className="text-gray-500 mt-1">Cadre légal</p>
                  </div>
                </div>
                <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-6 border border-indigo-200">
                  <p className="text-gray-700 leading-relaxed">
                    Les présentes mentions légales sont régies par le <strong className="text-indigo-700">droit guinéen</strong>. Tout litige relatif à l'utilisation
                    du site Lengo 360 sera soumis à la compétence exclusive des tribunaux de Conakry, Guinée.
                  </p>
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
                <p className="text-blue-100 mb-6">Pour toute question ou réclamation concernant le site :</p>
                <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4">
                    <Mail size={20} className="mb-2 text-blue-200" />
                    <p className="text-xs text-blue-200 mb-1">Email</p>
                    <a href="mailto:contact@lengo360.com" className="font-semibold hover:underline">
                      contact@lengo360.com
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
