// src/hooks/useFavorites.js
import { useState, useEffect, useCallback } from 'react';
import { userAPI } from '../services/api';

const useFavorites = () => {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadFavorites = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Utiliser l'endpoint dédié aux favoris
      const data = await userAPI.getFavoriteRecipes();
      
      if (data && Array.isArray(data)) {
        setFavorites(data);
        console.log(`✅ ${data.length} recettes favorites chargées`);
      } else {
        setFavorites([]);
        console.log('ℹ️ Aucune recette favorite');
      }
      
    } catch (err) {
      console.error('❌ Erreur lors du chargement des favoris:', err);
      setError('Impossible de charger vos recettes favorites');
      setFavorites([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshFavorites = useCallback(async () => {
    await loadFavorites();
  }, [loadFavorites]);

  const isRecipeFavorite = useCallback((recipeId) => {
    return favorites.some(recipe => recipe.id === recipeId);
  }, [favorites]);

  // Charger automatiquement au montage
  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  return {
    favorites,
    loading,
    error,
    refreshFavorites,
    isRecipeFavorite,
    setFavorites
  };
};

export default useFavorites;