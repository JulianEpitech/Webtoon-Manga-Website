'use client';

import { Zap, TrendingUp, Lock, User, ArrowRight, Sparkles, Heart, MessageCircle } from 'lucide-react';
import Link from 'next/link';

export default function LevelsSystemPage() {
  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <div className="w-full border-b border-[#3A80A3]/20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex items-center gap-3 mb-4">
            <Zap className="w-6 h-6 text-[#3A80A3]" />
            <span className="text-sm text-[#3A80A3] font-mono tracking-widest">SYSTEME DE PROGRESSION</span>
          </div>
          <h1 className="text-5xl font-black text-white mb-4">
            Progresse en Lisant
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl">
            Decouvre comment transformer tes lectures en progression. Gagne de l&apos;XP, monte de niveau et debloque des fonctionnalites exclusives.
          </p>
        </div>
      </div>

      {/* Contenu principal */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-20">

        {/* Section 1: Comment gagner de l'XP */}
        <section>
          <div className="flex items-center gap-3 mb-8">
            <div className="w-1 h-8 bg-gradient-to-b from-[#3A80A3] to-transparent"></div>
            <h2 className="text-3xl font-bold text-white">Comment Gagner de l&apos;XP</h2>
          </div>

          <div className="grid md:grid-cols-4 gap-6">
            {/* XP par chapitre */}
            <div className="group p-6 rounded-xl border border-[#3A80A3]/30 hover:border-[#3A80A3]/70 bg-gradient-to-br from-black/60 to-[#3A80A3]/5 hover:from-black/40 hover:to-[#3A80A3]/10 backdrop-blur-sm transition-all duration-300 hover:shadow-lg hover:shadow-[#3A80A3]/20">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-[#3A80A3]/30 to-[#3A80A3]/10 flex items-center justify-center flex-shrink-0 group-hover:from-[#3A80A3]/40 group-hover:to-[#3A80A3]/20 transition-all duration-300">
                  <Sparkles className="w-7 h-7 text-[#3A80A3] group-hover:scale-110 transition-transform duration-300" />
                </div>
                <div className="flex-1">
                  <h3 className="text-base font-bold text-white mb-1">Lire des chapitres</h3>
                  <p className="text-2xl font-black text-[#3A80A3] mb-2">+15 XP</p>
                  <p className="text-gray-400 text-xs">
                    Chaque chapitre complete
                  </p>
                </div>
              </div>
            </div>

            {/* Temps actif */}
            <div className="group p-6 rounded-xl border border-[#3A80A3]/30 hover:border-[#3A80A3]/70 bg-gradient-to-br from-black/60 to-[#3A80A3]/5 hover:from-black/40 hover:to-[#3A80A3]/10 backdrop-blur-sm transition-all duration-300 hover:shadow-lg hover:shadow-[#3A80A3]/20">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-[#3A80A3]/30 to-[#3A80A3]/10 flex items-center justify-center flex-shrink-0 group-hover:from-[#3A80A3]/40 group-hover:to-[#3A80A3]/20 transition-all duration-300">
                  <TrendingUp className="w-7 h-7 text-[#3A80A3] group-hover:scale-110 transition-transform duration-300" />
                </div>
                <div className="flex-1">
                  <h3 className="text-base font-bold text-white mb-1">Activite sur le site</h3>
                  <p className="text-2xl font-black text-[#3A80A3] mb-2">+50 XP</p>
                  <p className="text-gray-400 text-xs">
                    Toutes les 30 minutes
                  </p>
                </div>
              </div>
            </div>

            {/* Ajouter un favori */}
            <div className="group p-6 rounded-xl border border-[#3A80A3]/30 hover:border-[#3A80A3]/70 bg-gradient-to-br from-black/60 to-[#3A80A3]/5 hover:from-black/40 hover:to-[#3A80A3]/10 backdrop-blur-sm transition-all duration-300 hover:shadow-lg hover:shadow-[#3A80A3]/20">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-[#3A80A3]/30 to-[#3A80A3]/10 flex items-center justify-center flex-shrink-0 group-hover:from-[#3A80A3]/40 group-hover:to-[#3A80A3]/20 transition-all duration-300">
                  <Heart className="w-7 h-7 text-[#3A80A3] group-hover:scale-110 transition-transform duration-300" />
                </div>
                <div className="flex-1">
                  <h3 className="text-base font-bold text-white mb-1">Ajouter un favori</h3>
                  <p className="text-2xl font-black text-[#3A80A3] mb-2">+10 XP</p>
                  <p className="text-gray-400 text-xs">
                    Par manga ajoute
                  </p>
                </div>
              </div>
            </div>

            {/* Laisser un commentaire */}
            <div className="group p-6 rounded-xl border border-[#3A80A3]/30 hover:border-[#3A80A3]/70 bg-gradient-to-br from-black/60 to-[#3A80A3]/5 hover:from-black/40 hover:to-[#3A80A3]/10 backdrop-blur-sm transition-all duration-300 hover:shadow-lg hover:shadow-[#3A80A3]/20">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-[#3A80A3]/30 to-[#3A80A3]/10 flex items-center justify-center flex-shrink-0 group-hover:from-[#3A80A3]/40 group-hover:to-[#3A80A3]/20 transition-all duration-300">
                  <MessageCircle className="w-7 h-7 text-[#3A80A3] group-hover:scale-110 transition-transform duration-300" />
                </div>
                <div className="flex-1">
                  <h3 className="text-base font-bold text-white mb-1">Laisser un commentaire</h3>
                  <p className="text-2xl font-black text-[#3A80A3] mb-2">+20 XP</p>
                  <p className="text-gray-400 text-xs">
                    Par commentaire poste
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 p-5 rounded-lg bg-[#3A80A3]/5 border border-[#3A80A3]/20">
            <p className="text-gray-300 text-sm">
              <span className="font-bold text-[#3A80A3]">Important :</span> L&apos;XP se gagne automatiquement quand tu es connecte. Aucune action supplementaire n&apos;est necessaire !
            </p>
          </div>
        </section>

        {/* Section 1.5: Tu dois Etre Connecte */}
        <section>
          <div className="flex items-center gap-3 mb-8">
            <div className="w-1 h-8 bg-gradient-to-b from-[#3A80A3] to-transparent"></div>
            <h2 className="text-3xl font-bold text-white">Tu dois Etre Connecte</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-8 mb-8">
            {/* Sans compte */}
            <div className="p-8 rounded-xl border border-red-500/30 bg-red-500/5">
              <div className="flex items-center gap-2 mb-4">
                <Lock className="w-5 h-5 text-red-500" />
                <h3 className="text-lg font-bold text-white">Sans compte</h3>
              </div>
              <ul className="space-y-3 text-gray-400 text-sm">
                <li>Pas d&apos;XP gagne</li>
                <li>Pas de progression de niveau</li>
                <li>Pas d&apos;acces aux fonctionnalites</li>
                <li>Tes donnees ne sont pas sauvegardees</li>
              </ul>
            </div>

            {/* Avec compte */}
            <div className="p-8 rounded-xl border border-[#3A80A3]/50 bg-[#3A80A3]/5">
              <div className="flex items-center gap-2 mb-4">
                <User className="w-5 h-5 text-[#3A80A3]" />
                <h3 className="text-lg font-bold text-white">Avec un compte</h3>
              </div>
              <ul className="space-y-3 text-gray-400 text-sm">
                <li>+15 XP par chapitre lu</li>
                <li>+50 XP chaque 30 minutes</li>
                <li>Progression sauvegardee</li>
                <li>Acces a tous les deblocages</li>
              </ul>
            </div>
          </div>

          <div className="p-6 rounded-xl bg-gradient-to-r from-[#3A80A3]/10 to-[#3A80A3]/5 border border-[#3A80A3]/30">
            <p className="text-gray-300 text-center mb-4">
              <span className="text-[#3A80A3] font-bold">Pret a commencer ?</span> Cree un compte maintenant et commence ta progression.
            </p>
            <div className="flex justify-center gap-4">
              <Link
                href="/login"
                className="px-6 py-3 rounded-lg bg-[#3A80A3] hover:bg-[#3A80A3]/80 text-white font-bold transition-colors duration-300 flex items-center gap-2"
              >
                Se connecter
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/register"
                className="px-6 py-3 rounded-lg border border-[#3A80A3] text-[#3A80A3] hover:bg-[#3A80A3]/10 font-bold transition-colors duration-300 flex items-center gap-2"
              >
                Creer un compte
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Section 2: Niveaux & Progression */}
        <section>
          <div className="flex items-center gap-3 mb-8">
            <div className="w-1 h-8 bg-gradient-to-b from-[#3A80A3] to-transparent"></div>
            <h2 className="text-3xl font-bold text-white">Niveaux & Progression</h2>
          </div>

          <p className="text-gray-400 mb-12 max-w-3xl">
            7 rangs te separent du sommet. Progresse a travers chaque etape en gagnant de l&apos;XP jusqu&apos;a devenir Omniscient.
          </p>

          <div className="space-y-6">
            {/* Slime Puant */}
            <div className="group overflow-hidden rounded-xl border border-[#3A80A3]/20 hover:border-[#3A80A3]/50 bg-gradient-to-br from-black/60 to-black/40 backdrop-blur-sm transition-all duration-300 hover:shadow-lg">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-white mb-1">Slime Puant</h3>
                    <p className="text-xs text-gray-500">Niveau 1</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-[#3A80A3]/60">0</p>
                    <p className="text-xs text-gray-500">XP requis</p>
                  </div>
                </div>
                <div className="w-full h-2 bg-black/60 rounded-full overflow-hidden border border-[#3A80A3]/20">
                  <div className="h-full w-0 bg-gradient-to-r from-[#3A80A3] to-[#3A80A3]/60 rounded-full"></div>
                </div>
              </div>
              <div className="px-6 pb-6 pt-4 border-t border-[#3A80A3]/10">
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-700/30 border border-gray-600/30 text-xs text-gray-400 font-medium italic">
                    Aucun avantage
                  </span>
                </div>
              </div>
            </div>

            {/* Slime Guerrier */}
            <div className="group overflow-hidden rounded-xl border border-[#3A80A3]/30 hover:border-[#3A80A3]/60 bg-gradient-to-br from-black/50 to-black/40 backdrop-blur-sm transition-all duration-300 hover:shadow-lg hover:shadow-[#3A80A3]/20">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-white mb-1">Slime Guerrier</h3>
                    <p className="text-xs text-gray-500">Niveaux 2 a 5 - +50 XP/niveau</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-[#3A80A3]">500</p>
                    <p className="text-xs text-gray-500">XP depart</p>
                  </div>
                </div>
                <div className="w-full h-2 bg-black/60 rounded-full overflow-hidden border border-[#3A80A3]/20">
                  <div className="h-full w-1/12 bg-gradient-to-r from-[#3A80A3] to-[#3A80A3]/60 rounded-full transition-all duration-500"></div>
                </div>
              </div>
              <div className="px-6 pb-6 pt-4 border-t border-[#3A80A3]/15">
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3A80A3]/15 border border-[#3A80A3]/40 text-xs text-[#3A80A3] font-medium">
                    Badge de profil
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3A80A3]/15 border border-[#3A80A3]/40 text-xs text-[#3A80A3] font-medium">
                    Photo de profil
                  </span>
                </div>
              </div>
            </div>

            {/* Slime Aventurier */}
            <div className="group overflow-hidden rounded-xl border border-[#3A80A3]/35 hover:border-[#3A80A3]/70 bg-gradient-to-br from-black/50 to-[#3A80A3]/5 backdrop-blur-sm transition-all duration-300 hover:shadow-lg hover:shadow-[#3A80A3]/25">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-white mb-1">Slime Aventurier</h3>
                    <p className="text-xs text-gray-500">Niveaux 6 a 15 - +200 XP/niveau</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-[#3A80A3]">700</p>
                    <p className="text-xs text-gray-500">XP depart</p>
                  </div>
                </div>
                <div className="w-full h-2 bg-black/60 rounded-full overflow-hidden border border-[#3A80A3]/20">
                  <div className="h-full w-2/12 bg-gradient-to-r from-[#3A80A3] to-[#3A80A3]/60 rounded-full transition-all duration-500"></div>
                </div>
              </div>
              <div className="px-6 pb-6 pt-4 border-t border-[#3A80A3]/20">
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3A80A3]/20 border border-[#3A80A3]/50 text-xs text-[#3A80A3] font-medium hover:bg-[#3A80A3]/30 transition-colors">
                    Banniere personnalisee
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3A80A3]/20 border border-[#3A80A3]/50 text-xs text-[#3A80A3] font-medium hover:bg-[#3A80A3]/30 transition-colors">
                    Mis en avant
                  </span>
                </div>
              </div>
            </div>

            {/* Slime Noble */}
            <div className="group overflow-hidden rounded-xl border border-[#3A80A3]/40 hover:border-[#3A80A3]/80 bg-gradient-to-br from-[#3A80A3]/5 to-black/40 backdrop-blur-sm transition-all duration-300 hover:shadow-lg hover:shadow-[#3A80A3]/30">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-white mb-1">Slime Noble</h3>
                    <p className="text-xs text-gray-500">Niveaux 16 a 30 - +600 XP/niveau</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-[#3A80A3]">2.5K</p>
                    <p className="text-xs text-gray-500">XP depart</p>
                  </div>
                </div>
                <div className="w-full h-2 bg-black/60 rounded-full overflow-hidden border border-[#3A80A3]/30">
                  <div className="h-full w-3/12 bg-gradient-to-r from-[#3A80A3] via-[#3A80A3]/80 to-[#3A80A3]/60 rounded-full transition-all duration-500"></div>
                </div>
              </div>
              <div className="px-6 pb-6 pt-4 border-t border-[#3A80A3]/30">
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3A80A3]/25 border border-[#3A80A3]/60 text-xs text-[#3A80A3] font-medium hover:bg-[#3A80A3]/35 transition-all hover:shadow-sm hover:shadow-[#3A80A3]/40">
                    Giveaway prives
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3A80A3]/25 border border-[#3A80A3]/60 text-xs text-[#3A80A3] font-medium hover:bg-[#3A80A3]/35 transition-all hover:shadow-sm hover:shadow-[#3A80A3]/40">
                    Role Discord
                  </span>
                </div>
              </div>
            </div>

            {/* Slime Prince */}
            <div className="group overflow-hidden rounded-xl border border-[#3A80A3]/50 hover:border-[#3A80A3]/90 bg-gradient-to-br from-[#3A80A3]/10 to-black/40 backdrop-blur-sm transition-all duration-300 hover:shadow-xl hover:shadow-[#3A80A3]/35">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-white mb-1">Slime Prince</h3>
                    <p className="text-xs text-gray-400">Niveaux 31 a 50 - +1K XP/niveau</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-[#3A80A3]">10.9K</p>
                    <p className="text-xs text-gray-400">XP depart</p>
                  </div>
                </div>
                <div className="w-full h-2 bg-black/60 rounded-full overflow-hidden border border-[#3A80A3]/40">
                  <div className="h-full w-1/2 bg-gradient-to-r from-[#3A80A3] via-[#3A80A3]/90 to-[#3A80A3]/70 rounded-full transition-all duration-500"></div>
                </div>
              </div>
              <div className="px-6 pb-6 pt-4 border-t border-[#3A80A3]/40">
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3A80A3]/30 border border-[#3A80A3]/70 text-xs text-[#3A80A3] font-medium hover:bg-[#3A80A3]/40 transition-all hover:shadow-md hover:shadow-[#3A80A3]/50">
                    Giveaway prives
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3A80A3]/30 border border-[#3A80A3]/70 text-xs text-[#3A80A3] font-medium hover:bg-[#3A80A3]/40 transition-all hover:shadow-md hover:shadow-[#3A80A3]/50">
                    Role Discord
                  </span>
                </div>
              </div>
            </div>

            {/* Slime Empereur */}
            <div className="group overflow-hidden rounded-xl border border-[#3A80A3]/60 hover:border-[#3A80A3] bg-gradient-to-br from-[#3A80A3]/15 to-black/40 backdrop-blur-sm transition-all duration-300 hover:shadow-2xl hover:shadow-[#3A80A3]/40">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-white mb-1">Slime Empereur</h3>
                    <p className="text-xs text-gray-300">Niveaux 51 a 75 - +2K XP/niveau</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-[#3A80A3]">29.9K</p>
                    <p className="text-xs text-gray-300">XP depart</p>
                  </div>
                </div>
                <div className="w-full h-2 bg-black/60 rounded-full overflow-hidden border border-[#3A80A3]/50">
                  <div className="h-full w-3/4 bg-gradient-to-r from-[#3A80A3] via-[#3A80A3] to-[#3A80A3]/80 rounded-full transition-all duration-500"></div>
                </div>
              </div>
              <div className="px-6 pb-6 pt-4 border-t border-[#3A80A3]/50">
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3A80A3]/40 border border-[#3A80A3]/80 text-xs text-white font-medium hover:bg-[#3A80A3]/50 transition-all hover:shadow-md hover:shadow-[#3A80A3]/60">
                    Chapitres premium
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3A80A3]/40 border border-[#3A80A3]/80 text-xs text-white font-medium hover:bg-[#3A80A3]/50 transition-all hover:shadow-md hover:shadow-[#3A80A3]/60">
                    Role Discord
                  </span>
                </div>
              </div>
            </div>

            {/* Slime Omniscient */}
            <div className="group overflow-hidden rounded-xl border border-[#3A80A3]/80 hover:border-[#3A80A3] bg-gradient-to-br from-[#3A80A3]/20 to-[#3A80A3]/5 backdrop-blur-sm transition-all duration-300 hover:shadow-2xl hover:shadow-[#3A80A3]/50 relative">
              <div className="absolute inset-0 bg-gradient-radial from-[#3A80A3]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
              <div className="p-6 relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-bold bg-gradient-to-r from-[#3A80A3] to-[#3A80A3] bg-clip-text text-transparent mb-1">Slime Omniscient</h3>
                    <p className="text-xs text-gray-200">Niveaux 76 a 100 - +3K XP/niveau</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-[#3A80A3]">77.9K</p>
                    <p className="text-xs text-gray-200">XP depart</p>
                  </div>
                </div>
                <div className="w-full h-2 bg-black/60 rounded-full overflow-hidden border border-[#3A80A3]/60">
                  <div className="h-full w-full bg-gradient-to-r from-[#3A80A3] via-[#3A80A3] to-[#3A80A3]/80 rounded-full transition-all duration-500 animate-pulse"></div>
                </div>
              </div>
              <div className="px-6 pb-6 pt-4 border-t border-[#3A80A3]/60 relative z-10">
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3A80A3]/50 border border-[#3A80A3] text-xs text-white font-bold hover:bg-[#3A80A3]/60 transition-all hover:shadow-lg hover:shadow-[#3A80A3]">
                    Venere
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3A80A3]/50 border border-[#3A80A3] text-xs text-white font-bold hover:bg-[#3A80A3]/60 transition-all hover:shadow-lg hover:shadow-[#3A80A3]">
                    Role Discord
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3A80A3]/50 border border-[#3A80A3] text-xs text-white font-bold hover:bg-[#3A80A3]/60 transition-all hover:shadow-lg hover:shadow-[#3A80A3]">
                    Acces a tout
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Notes importantes */}
          <div className="mt-12 p-6 rounded-xl bg-gradient-to-br from-[#3A80A3]/10 to-black/60 border border-[#3A80A3]/30">
            <h3 className="text-lg font-bold text-[#3A80A3] mb-4">
              Notes importantes
            </h3>
            <ul className="space-y-3 text-gray-300 text-sm">
              <li className="flex items-start gap-2">
                <span className="text-[#3A80A3] mt-1">•</span>
                <span><strong className="text-white">L&apos;XP est non cumulative</strong> - Chaque niveau demande son propre montant d&apos;XP depuis 0. Quand tu montes de niveau, ta barre d&apos;XP revient a zero.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#3A80A3] mt-1">•</span>
                <span><strong className="text-white">Progression croissante</strong> - Plus tu montes en niveau, plus l&apos;XP requise augmente.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#3A80A3] mt-1">•</span>
                <span><strong className="text-white">Rangs de progression</strong> - Les rangs representent ton evolution en tant que lecteur.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#3A80A3] mt-1">•</span>
                <span><strong className="text-white">Deblocages</strong> - Certaines fonctionnalites sont debloquees selon ton rang ou niveau.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#3A80A3] mt-1">•</span>
                <span><strong className="text-white">Connexion requise</strong> - Le systeme de niveaux est reserve aux utilisateurs connectes.</span>
              </li>
            </ul>
          </div>

          <div className="mt-6 grid md:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-[#3A80A3]/5 border border-[#3A80A3]/20">
              <p className="text-sm text-gray-300">
                <span className="font-bold text-[#3A80A3]">Systeme Equitable</span> - Nous surveillons les activites anormales
              </p>
            </div>
            <div className="p-4 rounded-lg bg-[#3A80A3]/5 border border-[#3A80A3]/20">
              <p className="text-sm text-gray-300">
                <span className="font-bold text-[#3A80A3]">Progresse Honnetement</span> - La triche entraine des consequences
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: Deblocages */}
        <section>
          <div className="flex items-center gap-3 mb-8">
            <div className="w-1 h-8 bg-gradient-to-b from-[#3A80A3] to-transparent"></div>
            <h2 className="text-3xl font-bold text-white">Fonctionnalites Debloquees</h2>
          </div>

          <p className="text-gray-400 mb-8 max-w-2xl">
            Chaque niveau te rapproche de nouveaux avantages. Plus tu progresses, plus tu accedes a des fonctionnalites exclusives.
          </p>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: Lock, title: 'Debuts modestes', desc: 'Tu commences ton aventure' },
              { icon: TrendingUp, title: 'Progression rapide', desc: 'Les premiers niveaux se montent facilement' },
              { icon: Sparkles, title: 'Recompenses rares', desc: 'Les niveaux eleves offrent des avantages uniques' },
            ].map((item, index) => (
              <div
                key={index}
                className="p-6 rounded-xl border border-[#3A80A3]/30 hover:border-[#3A80A3]/60 bg-black/50 backdrop-blur-sm transition-colors duration-300 text-center"
              >
                <item.icon className="w-10 h-10 text-[#3A80A3] mx-auto mb-4" />
                <h3 className="text-lg font-bold text-white mb-2">{item.title}</h3>
                <p className="text-gray-400 text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Section: Commencer l'aventure */}
        <section className="py-12 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-[#3A80A3] hover:bg-[#3A80A3]/80 text-white font-bold transition-all duration-300 hover:gap-3"
          >
            Commencer l&apos;aventure
            <ArrowRight className="w-5 h-5" />
          </Link>
        </section>

      </div>
    </div>
  );
}
