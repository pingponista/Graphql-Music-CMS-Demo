import React, { useState } from 'react';
import { gql, useQuery } from '@apollo/client';
import { Search, Sparkles, Music, AlertCircle, RefreshCw } from 'lucide-react';

// Exact query specified: only id, name, and genre
export const GET_ARTISTS = gql`
  query GetArtists {
    artists {
      id
      name
      genre
    }
  }
`;

export default function ArtistList({ selectedArtistId, onSelectArtist }) {
  const { loading, error, data, refetch } = useQuery(GET_ARTISTS);
  const [searchTerm, setSearchTerm] = useState('');

  // Local filtering to demonstrate zero-lag Client side speed
  const filteredArtists = data?.artists.filter(artist => {
    const matchesSearch = artist.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesGenre = artist.genre?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch || matchesGenre;
  }) || [];

  return (
    <div className="flex flex-col h-full bg-music-900/40 border-r border-slate-800/80">
      {/* Header Search Section */}
      <div className="p-4 border-b border-slate-800/80 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Music className="w-5 h-5 text-music-primary" />
            <h2 className="text-lg font-bold tracking-tight text-white">Artistas</h2>
          </div>
          <button 
            onClick={() => refetch()} 
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            title="Refrescar lista"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar artista o género..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm bg-music-950 border border-slate-800 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-music-primary/75 focus:ring-1 focus:ring-music-primary/75 transition-all"
          />
        </div>
      </div>

      {/* List Container */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {loading && (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400 space-y-3">
            <RefreshCw className="w-6 h-6 animate-spin text-music-primary" />
            <span className="text-xs">Cargando catálogo...</span>
          </div>
        )}

        {error && (
          <div className="flex flex-col items-center justify-center p-4 bg-red-950/20 border border-red-800/30 rounded-lg text-red-400 text-center space-y-2">
            <AlertCircle className="w-6 h-6" />
            <span className="text-xs font-semibold">Error al cargar</span>
            <p className="text-[11px] leading-tight opacity-80">{error.message}</p>
          </div>
        )}

        {!loading && !error && filteredArtists.length === 0 && (
          <div className="text-center py-12 text-slate-500 text-sm">
            No se encontraron artistas
          </div>
        )}

        {!loading && !error && filteredArtists.map((artist) => {
          const isSelected = artist.id === selectedArtistId;
          return (
            <button
              key={artist.id}
              onClick={() => onSelectArtist(artist.id)}
              className={`w-full text-left p-3.5 rounded-xl transition-all duration-300 flex items-center justify-between group ${
                isSelected
                  ? 'bg-music-primary text-white shadow-lg shadow-music-primary/20 scale-[1.01]'
                  : 'bg-slate-900/40 hover:bg-slate-800/60 text-slate-300 border border-transparent hover:border-slate-800'
              }`}
            >
              <div className="space-y-1 pr-2">
                <p className={`font-semibold text-sm tracking-wide ${isSelected ? 'text-white' : 'text-slate-100 group-hover:text-white'}`}>
                  {artist.name}
                </p>
                <p className={`text-xs ${isSelected ? 'text-indigo-100' : 'text-slate-400'}`}>
                  {artist.genre || 'Género no especificado'}
                </p>
              </div>

              {isSelected ? (
                <div className="w-2 h-2 rounded-full bg-music-secondary animate-pulse" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-music-secondary transition-opacity" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
