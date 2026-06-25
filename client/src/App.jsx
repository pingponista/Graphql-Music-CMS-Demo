import React, { useState } from 'react';
import { User, Music, HelpCircle } from 'lucide-react';
import ArtistList from './components/ArtistList';
import ArtistDetail from './components/ArtistDetail';

const USERS = [
  { id: '1', username: 'melomanox', email: 'contacto@melomano.com', role: 'Melómano Senior' },
  { id: '2', username: 'indie_lover', email: 'lucia@indierock.me', role: 'Indie Enthusiast' },
  { id: '3', username: 'audio_critique', email: 'carlos@soundcheck.com', role: 'Crítico de Audio' },
];

export default function App() {
  const [selectedArtistId, setSelectedArtistId] = useState(null);
  const [activeUser, setActiveUser] = useState(USERS[0]);

  return (
    <div className="h-screen flex flex-col bg-music-950 text-slate-100 overflow-hidden font-sans">
      
      {/* Top Navbar */}
      <header className="h-16 shrink-0 bg-music-900 border-b border-slate-800/80 flex items-center justify-between px-6 z-20 shadow-md">
        
        {/* Brand */}
        <div className="flex items-center gap-2">
          <div className="p-2 bg-music-primary/10 border border-music-primary/20 rounded-xl text-music-primary">
            <Music className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white flex items-center gap-1.5">
              <span>Indie Pop CMS</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-music-secondary/20 text-music-secondary font-mono border border-music-secondary/30">
                CLIENT DEMO
              </span>
            </h1>
            <p className="text-[10px] text-slate-400">Powered by Apollo & GraphQL Local Cache</p>
          </div>
        </div>

        {/* Info Box explaining the offline/instant update */}
        <div className="hidden lg:flex items-center gap-2.5 px-4 py-1.5 bg-slate-900/50 border border-slate-800 rounded-full max-w-md text-[11px] text-slate-400">
          <HelpCircle className="w-4 h-4 text-music-secondary shrink-0" />
          <span>
            Las reseñas usan la función <b>update</b> de Apollo. Al guardar, se escribe directo en caché. Cero refetch a la red.
          </span>
        </div>

        {/* User Switcher */}
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-semibold text-white">@{activeUser.username}</p>
            <p className="text-[9px] text-slate-400">{activeUser.role}</p>
          </div>
          <div className="relative group">
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl p-2 cursor-pointer hover:border-music-primary/40 hover:bg-slate-800/50 transition-all select-none">
              <div className="w-8 h-8 rounded-lg bg-music-primary/10 border border-music-primary/20 flex items-center justify-center text-music-primary shadow-sm">
                <User className="w-4 h-4" />
              </div>
              <select
                value={activeUser.id}
                onChange={(e) => {
                  const user = USERS.find(u => u.id === e.target.value);
                  if (user) setActiveUser(user);
                }}
                className="bg-transparent text-xs font-medium text-slate-200 pr-4 focus:outline-none cursor-pointer border-none appearance-none"
              >
                {USERS.map(u => (
                  <option key={u.id} value={u.id} className="bg-music-900 text-slate-200">
                    {u.username}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

      </header>

      {/* Main Layout Area */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Sidebar: Artist List (Takes 1/4 of space on large screens) */}
        <aside className="w-full sm:w-80 md:w-96 shrink-0 h-full">
          <ArtistList 
            selectedArtistId={selectedArtistId}
            onSelectArtist={setSelectedArtistId}
          />
        </aside>

        {/* Main Content: Artist Details */}
        <main className="flex-1 h-full overflow-hidden bg-music-950">
          <ArtistDetail 
            artistId={selectedArtistId}
            activeUserId={activeUser.id}
          />
        </main>

      </div>

    </div>
  );
}
