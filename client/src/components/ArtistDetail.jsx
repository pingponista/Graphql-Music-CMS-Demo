import React, { useState } from 'react';
import { gql, useQuery } from '@apollo/client';
import { Star, Clock, Calendar, MessageSquare, Plus, ChevronDown, ChevronUp, Music, User } from 'lucide-react';
import AddReviewForm from './AddReviewForm';

export const GET_ARTIST_DETAIL = gql`
  query GetArtistDetail($id: ID!) {
    artist(id: $id) {
      id
      name
      genre
      biography
      albums {
        id
        title
        releaseYear
        averageRating
        tracks {
          id
          title
          durationFormatted
        }
        reviews {
          id
          title
          content
          rating
          createdAt
          author {
            id
            username
          }
        }
      }
    }
  }
`;

export default function ArtistDetail({ artistId, activeUserId }) {
  const { loading, error, data } = useQuery(GET_ARTIST_DETAIL, {
    variables: { id: artistId },
    skip: !artistId,
  });

  const [expandedAlbums, setExpandedAlbums] = useState({});
  const [activeFormAlbumId, setActiveFormAlbumId] = useState(null);

  if (!artistId) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-glow">
        <div className="w-16 h-16 rounded-full bg-slate-900/80 border border-slate-800 flex items-center justify-center mb-4 text-music-primary shadow-lg shadow-music-primary/5">
          <Music className="w-8 h-8 animate-pulse-slow" />
        </div>
        <h3 className="text-xl font-bold text-white mb-2">Ningún Artista Seleccionado</h3>
        <p className="text-slate-400 text-sm max-w-sm">
          Explora la lista de la izquierda para ver álbumes, pistas, y opiniones o agregar tus propias reseñas.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="space-y-3 text-center">
          <div className="w-10 h-10 border-4 border-music-primary/20 border-t-music-primary rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-400 text-xs tracking-wider uppercase">Cargando detalles...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <div className="max-w-md bg-red-950/20 border border-red-800/30 rounded-2xl p-6 text-center space-y-4">
          <div className="w-12 h-12 bg-red-950/50 text-red-400 rounded-full flex items-center justify-center mx-auto">
            <Star className="w-6 h-6" />
          </div>
          <h4 className="text-lg font-semibold text-white">Error al cargar artista</h4>
          <p className="text-sm text-red-400/90">{error.message}</p>
        </div>
      </div>
    );
  }

  const artist = data?.artist;
  if (!artist) return null;

  const toggleAlbum = (albumId) => {
    setExpandedAlbums(prev => ({
      ...prev,
      [albumId]: !prev[albumId]
    }));
  };

  const renderStars = (rating) => {
    return (
      <div className="flex gap-0.5">
        {[...Array(5)].map((_, i) => (
          <Star
            key={i}
            className={`w-3.5 h-3.5 ${
              i < Math.round(rating) 
                ? 'fill-amber-400 text-amber-400' 
                : 'text-slate-700'
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="h-full overflow-y-auto bg-glow p-6 md:p-8 space-y-8">
      {/* Artist Profile Header */}
      <div className="relative glass-panel rounded-2xl p-6 md:p-8 overflow-hidden shadow-2xl">
        {/* Glow overlay */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-music-primary/10 to-music-secondary/10 rounded-full filter blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          <div className="inline-block px-3 py-1 text-xs font-semibold bg-music-primary/20 text-indigo-300 border border-music-primary/30 rounded-full uppercase tracking-wider">
            {artist.genre || 'Indie'}
          </div>
          <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text">
            {artist.name}
          </h1>
          {artist.biography && (
            <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-3xl font-light">
              {artist.biography}
            </p>
          )}
        </div>
      </div>

      {/* Albums Section */}
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-white tracking-wide border-b border-slate-800/80 pb-3 flex items-center gap-2">
          <span>Álbumes Publicados</span>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-400">
            {artist.albums?.length || 0}
          </span>
        </h2>

        {(!artist.albums || artist.albums.length === 0) ? (
          <div className="text-center py-12 text-slate-500 bg-slate-900/20 border border-slate-800/50 rounded-xl">
            No hay álbumes registrados para este artista.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {artist.albums.map((album) => {
              const isExpanded = expandedAlbums[album.id] ?? true; // Default expanded
              const isFormActive = activeFormAlbumId === album.id;

              return (
                <div key={album.id} className="glass-panel rounded-xl overflow-hidden transition-all duration-300 hover:border-slate-700/80">
                  {/* Album Header Bar */}
                  <div 
                    onClick={() => toggleAlbum(album.id)}
                    className="p-5 flex items-center justify-between cursor-pointer hover:bg-slate-800/20 transition-colors select-none"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-music-primary/20 to-music-secondary/20 border border-slate-700/50 rounded-lg flex items-center justify-center text-music-primary shadow-inner">
                        <Music className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-white text-lg hover:text-music-secondary transition-colors">
                          {album.title}
                        </h3>
                        <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {album.releaseYear}
                          </span>
                          {album.averageRating && (
                            <>
                              <span className="w-1 h-1 rounded-full bg-slate-700" />
                              <div className="flex items-center gap-1.5">
                                {renderStars(album.averageRating)}
                                <span className="text-amber-400 font-semibold">{album.averageRating}</span>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveFormAlbumId(isFormActive ? null : album.id);
                        }}
                        className={`p-2 rounded-lg transition-all duration-200 ${
                          isFormActive 
                            ? 'bg-music-highlight/20 text-music-highlight border border-music-highlight/40' 
                            : 'bg-music-primary/10 text-music-primary hover:bg-music-primary/20 border border-music-primary/20'
                        }`}
                        title="Escribir Reseña"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                      <div className="p-2 text-slate-500">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>
                    </div>
                  </div>

                  {/* Album Nested Sections */}
                  {isExpanded && (
                    <div className="border-t border-slate-800/80 bg-music-950/20 grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-850">
                      
                      {/* Left: Tracks List (5 columns) */}
                      <div className="lg:col-span-5 p-5 space-y-3">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                          <span>Lista de Canciones</span>
                          <span className="text-[10px] text-slate-500 font-normal">
                            {album.tracks?.length || 0} canciones
                          </span>
                        </h4>

                        {(!album.tracks || album.tracks.length === 0) ? (
                          <p className="text-xs text-slate-500 italic py-4">No hay canciones cargadas.</p>
                        ) : (
                          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                            {album.tracks.map((track, idx) => (
                              <div 
                                key={track.id} 
                                className="flex items-center justify-between text-xs py-2 px-2.5 rounded-md hover:bg-slate-800/30 text-slate-300 hover:text-white transition-colors"
                              >
                                <div className="flex items-center gap-3">
                                  <span className="text-slate-600 w-4 font-mono text-[10px]">{String(idx + 1).padStart(2, '0')}</span>
                                  <span className="font-medium">{track.title}</span>
                                </div>
                                <span className="flex items-center gap-1 text-[10px] text-slate-500 font-mono">
                                  <Clock className="w-3 h-3 text-slate-600" />
                                  {track.durationFormatted || '0:00'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Right: Reviews & Add Review (7 columns) */}
                      <div className="lg:col-span-7 p-5 space-y-4 flex flex-col justify-between">
                        
                        {/* Dynamic Add Review Form */}
                        {isFormActive && (
                          <div className="bg-slate-900/60 border border-slate-850 rounded-xl p-4 mb-4 shadow-inner">
                            <AddReviewForm 
                              albumId={album.id} 
                              artistId={artist.id}
                              activeUserId={activeUserId}
                              onSuccess={() => setActiveFormAlbumId(null)}
                            />
                          </div>
                        )}

                        <div className="space-y-3">
                          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-music-secondary" />
                            <span>Reseñas de la comunidad</span>
                            <span className="text-[10px] text-slate-500 font-normal">
                              ({album.reviews?.length || 0})
                            </span>
                          </h4>

                          {(!album.reviews || album.reviews.length === 0) ? (
                            <div className="py-6 text-center border border-dashed border-slate-800/80 rounded-xl text-slate-500 text-xs">
                              Aún no hay reseñas. Sé el primero en opinar haciendo clic en el botón "+".
                            </div>
                          ) : (
                            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                              {album.reviews.map((review) => (
                                <div key={review.id} className="bg-slate-900/40 border border-slate-800/40 rounded-xl p-3.5 space-y-2">
                                  <div className="flex items-start justify-between">
                                    <div className="space-y-0.5">
                                      <h5 className="font-semibold text-xs text-white">
                                        {review.title || 'Reseña sin título'}
                                      </h5>
                                      <div className="flex items-center gap-2 text-[10px] text-slate-500">
                                        <span className="flex items-center gap-1 text-slate-400">
                                          <User className="w-3 h-3 text-music-primary" />
                                          {review.author?.username || 'Usuario Anónimo'}
                                        </span>
                                        <span>•</span>
                                        <span>
                                          {review.createdAt 
                                            ? new Date(review.createdAt).toLocaleDateString('es-ES', { dateStyle: 'short' })
                                            : 'Fecha reciente'}
                                        </span>
                                      </div>
                                    </div>
                                    {renderStars(review.rating)}
                                  </div>
                                  
                                  {review.content && (
                                    <p className="text-slate-300 text-xs leading-relaxed font-light">
                                      {review.content}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                      </div>

                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
