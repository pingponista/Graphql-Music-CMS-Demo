import React, { useState } from 'react';
import { gql, useMutation } from '@apollo/client';
import { Star, Send, X, AlertCircle } from 'lucide-react';
import { GET_ARTIST_DETAIL } from './ArtistDetail';

const ADD_REVIEW = gql`
  mutation AddReview($input: AddReviewInput!) {
    addReview(input: $input) {
      id
      title
      content
      rating
      createdAt
      album {
        id
      }
      author {
        id
        username
      }
    }
  }
`;

export default function AddReviewForm({ albumId, artistId, activeUserId, onSuccess }) {
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [hoverRating, setHoverRating] = useState(0);

  const [addReview, { loading, error }] = useMutation(ADD_REVIEW, {
    update(cache, { data: { addReview } }) {
      try {
        // Read the current state of GET_ARTIST_DETAIL query from cache
        const cachedData = cache.readQuery({
          query: GET_ARTIST_DETAIL,
          variables: { id: artistId }
        });

        if (cachedData && cachedData.artist) {
          // Map over the albums, updating the specific album with the new review
          const updatedAlbums = cachedData.artist.albums.map((album) => {
            if (album.id === albumId) {
              const newReviews = [...album.reviews, addReview];
              
              // Calculate the new average rating locally in the cache
              const sum = newReviews.reduce((acc, r) => acc + r.rating, 0);
              const newAverage = Number((sum / newReviews.length).toFixed(2));

              return {
                ...album,
                reviews: newReviews,
                averageRating: newAverage
              };
            }
            return album;
          });

          // Write the updated query result back to Apollo cache
          cache.writeQuery({
            query: GET_ARTIST_DETAIL,
            variables: { id: artistId },
            data: {
              artist: {
                ...cachedData.artist,
                albums: updatedAlbums
              }
            }
          });
        }
      } catch (err) {
        console.warn('Could not update cache directly, fallback might be needed.', err);
      }
    },
    onCompleted: () => {
      // Clear form
      setTitle('');
      setContent('');
      setRating(5);
      if (onSuccess) onSuccess();
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!content.trim()) return;

    addReview({
      variables: {
        input: {
          albumId: albumId,
          userId: activeUserId, // Passed dynamically from active user selection
          title: title.trim() || null,
          content: content.trim(),
          rating: parseInt(rating, 10),
        }
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
          Agregar Nueva Reseña
        </h4>
        <button 
          type="button" 
          onClick={onSuccess} 
          className="text-slate-400 hover:text-white transition-colors"
          title="Cancelar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Star Selector */}
      <div className="flex items-center gap-2">
        <label className="text-xs text-slate-400 font-medium">Puntuación:</label>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((starValue) => {
            const isFilled = hoverRating ? starValue <= hoverRating : starValue <= rating;
            return (
              <button
                key={starValue}
                type="button"
                onClick={() => setRating(starValue)}
                onMouseEnter={() => setHoverRating(starValue)}
                onMouseLeave={() => setHoverRating(0)}
                className="p-0.5 focus:outline-none transition-transform active:scale-125"
              >
                <Star
                  className={`w-5 h-5 transition-colors ${
                    isFilled 
                      ? 'fill-amber-400 text-amber-400' 
                      : 'text-slate-700 hover:text-amber-300'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Title Input */}
      <div className="space-y-1">
        <input
          type="text"
          placeholder="Título corto (ej. ¡Una obra maestra!, Decepcionante)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full text-xs px-3 py-2 bg-music-950 border border-slate-800 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-music-primary/50 focus:ring-1 focus:ring-music-primary/50 transition-all"
        />
      </div>

      {/* Content Textarea */}
      <div className="space-y-1">
        <textarea
          required
          rows="3"
          placeholder="Escribe tu opinión sobre el álbum..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full text-xs px-3 py-2 bg-music-950 border border-slate-800 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:border-music-primary/50 focus:ring-1 focus:ring-music-primary/50 transition-all resize-none"
        ></textarea>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-2.5 bg-red-950/20 border border-red-800/30 rounded-lg text-red-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error.message}</span>
        </div>
      )}

      {/* Submit Button */}
      <button
        type="submit"
        disabled={loading}
        className="w-full py-2 px-4 text-xs font-semibold text-white bg-music-primary hover:bg-indigo-500 rounded-lg shadow-md shadow-music-primary/10 flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none transition-all"
      >
        {loading ? (
          <>
            <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
            <span>Guardando en caché...</span>
          </>
        ) : (
          <>
            <Send className="w-3.5 h-3.5" />
            <span>Publicar Reseña</span>
          </>
        )}
      </button>
    </form>
  );
}
