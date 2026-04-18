// src/components/RecipeList.jsx
import React, { useState, useEffect } from 'react';
import RecipeCard from './RecipeCard';
import { recipeAPI, userAPI } from '../services/api';
import { Grid, Button, CircularProgress, Alert, Snackbar, Box, Typography } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';

const RecipeList = ({ recommendations = [], title = "Recommandations" }) => {
  const [recipes, setRecipes] = useState(recommendations);
  const [loading, setLoading] = useState(!recommendations.length);
  const [error, setError] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [userLikes, setUserLikes] = useState([]);

  useEffect(() => {
    if (!recommendations.length) {
      fetchRecommendations();
    }
    loadUserLikes();
  }, []);

  const loadUserLikes = async () => {
    try {
      const profile = await userAPI.getProfile();
      const likedRecipeIds = profile.preferences?.liked_recipes || [];
      setUserLikes(likedRecipeIds);
    } catch (error) {
      console.warn('Erreur lors du chargement des likes:', error);
    }
  };

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Recharger les likes avant de récupérer les recommandations
      await loadUserLikes();
      
      const data = await recipeAPI.getRecommendations();
      
      if (data && data.length > 0) {
        setRecipes(data);
        showSnackbar('Recommandations mises à jour !', 'success');
      } else {
        setRecipes([]);
        showSnackbar('Aucune recommandation disponible', 'info');
      }
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      setError('Impossible de charger les recommandations');
      showSnackbar('Erreur lors du chargement', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showSnackbar = (message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  const handleRefresh = () => {
    fetchRecommendations();
  };

  const handleLikeRecipe = async (recipeId) => {
    try {
      // Déterminer si la recette est déjà likée
      const isCurrentlyLiked = userLikes.includes(recipeId.toString());
      
      // Appeler l'API avec l'action appropriée
      await recipeAPI.likeRecipe(recipeId, isCurrentlyLiked ? 'unlike' : 'like');
      
      // Mettre à jour la liste locale des likes
      const updatedLikes = isCurrentlyLiked
        ? userLikes.filter(id => id !== recipeId.toString())
        : [...userLikes, recipeId.toString()];
      
      setUserLikes(updatedLikes);
      
      showSnackbar(
        isCurrentlyLiked 
          ? 'Recette retirée de vos favoris' 
          : 'Recette ajoutée à vos favoris !', 
        'success'
      );
      
      // Rafraîchir les recommandations après un like
      setTimeout(() => {
        fetchRecommendations();
      }, 1000);
      
    } catch (error) {
      console.error('Error liking recipe:', error);
      showSnackbar('Erreur lors de la mise à jour des favoris', 'error');
    }
  };

  const handleLikeUpdate = (recipeId, isLiked) => {
    // Mettre à jour la liste locale des likes
    const updatedLikes = isLiked
      ? [...userLikes, recipeId.toString()]
      : userLikes.filter(id => id !== recipeId.toString());
    
    setUserLikes(updatedLikes);
  };

  // Fonction pour vérifier si une recette est likée
  const isRecipeLiked = (recipe) => {
    return userLikes.includes(recipe.id?.toString());
  };

  if (loading) {
    return (
      <Box className="flex flex-col items-center justify-center h-64">
        <CircularProgress />
        <Typography variant="body1" className="mt-4 text-gray-600">
          Chargement des recommandations...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box className="text-center py-8">
        <Alert severity="error" className="mb-4">
          {error}
        </Alert>
        <Button
          variant="contained"
          startIcon={<RefreshIcon />}
          onClick={fetchRecommendations}
        >
          Réessayer
        </Button>
      </Box>
    );
  }

  if (!recipes.length) {
    return (
      <Box className="text-center py-8">
        <Alert severity="info" className="mb-4">
          Aucune recette à afficher pour le moment.
        </Alert>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={fetchRecommendations}
        >
          Actualiser
        </Button>
      </Box>
    );
  }

  return (
    <div className="recipe-list-container">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">{title}</h2>
        <div className="flex items-center gap-2">
          <Typography variant="body2" color="textSecondary">
            {userLikes.length} favoris
          </Typography>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={handleRefresh}
            className="btn-secondary"
          >
            Actualiser
          </Button>
        </div>
      </div>

      <Grid container spacing={4}>
        {recipes.map((item, index) => {
          const recipe = item.recipe || item;
          const isLiked = isRecipeLiked(recipe);
          
          return (
            <Grid item xs={12} sm={6} md={4} lg={3} key={recipe.id || index}>
              <RecipeCard 
                recipe={recipe}
                initialLiked={isLiked}
                score={item.score}
                reason={item.reason}
                onLike={handleLikeRecipe}
                onLikeUpdate={handleLikeUpdate}
                showSimilar={true}
                showTimeSpent={false}
              />
            </Grid>
          );
        })}
      </Grid>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={handleCloseSnackbar}
        message={snackbar.message}
      />
    </div>
  );
};

export default RecipeList;