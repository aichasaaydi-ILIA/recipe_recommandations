// src/pages/RecipeDetail.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Button,
  Chip,
  Box,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  IconButton,
  CircularProgress,
  Alert,
  Rating,
  Link
} from '@mui/material';
import {
  Favorite,
  FavoriteBorder,
  AccessTime,
  Restaurant,
  LocalDining,
  ShoppingCart,
  Timer,
  ArrowBack,
  Share,
  YouTube // Nouvelle icône pour YouTube
} from '@mui/icons-material';
import { recipeAPI, authAPI, userAPI } from '../services/api';

const RecipeDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isLiked, setIsLiked] = useState(false);
  const [similarRecipes, setSimilarRecipes] = useState([]);
  const [viewTimer, setViewTimer] = useState(0);
  const [userRating, setUserRating] = useState(0);
  const [youtubeLink, setYoutubeLink] = useState(''); // Nouvel état pour le lien YouTube
  
  // Références pour suivre le temps
  const timerRef = useRef(null);
  const startTimeRef = useRef(null);
  const hasRecordedRef = useRef(false);

  useEffect(() => {
    fetchRecipe();
    
    // Démarrer le tracking du temps quand le composant est monté
    startTimeTracking();
    
    return () => {
      // Arrêter le tracking et enregistrer quand le composant est démonté
      stopTimeTracking();
    };
  }, [id]);

  const startTimeTracking = () => {
    startTimeRef.current = Date.now();
    hasRecordedRef.current = false;
    
    // Démarrer le timer pour l'affichage en temps réel
    timerRef.current = setInterval(() => {
      setViewTimer(prev => prev + 1);
    }, 1000);
  };

  const stopTimeTracking = async () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    // Calculer le temps total passé
    if (startTimeRef.current && !hasRecordedRef.current) {
      const endTime = Date.now();
      const timeSpent = Math.floor((endTime - startTimeRef.current) / 1000); // en secondes
      
      // Enregistrer seulement si l'utilisateur est connecté et a passé plus de 10 secondes
      if (authAPI.isAuthenticated() && timeSpent > 10 && recipe) {
        hasRecordedRef.current = true;
        
        try {
          // Enregistrer le temps passé
          await recipeAPI.recordView(id, timeSpent);
          console.log(`Temps passé enregistré: ${timeSpent} secondes sur la recette ${id}`);
        } catch (error) {
          console.error('Erreur lors de l\'enregistrement du temps:', error);
        }
      }
    }
  };

  // Fonction pour enregistrer manuellement le temps (si l'utilisateur reste longtemps sur la page)
  const recordTimePeriodically = async () => {
    if (!authAPI.isAuthenticated() || hasRecordedRef.current || !recipe) {
      return;
    }
    
    // Toutes les 30 secondes, enregistrer le temps intermédiaire
    const timeSpent = Math.floor((Date.now() - startTimeRef.current) / 1000);
    
    if (timeSpent >= 30 && timeSpent % 30 === 0) {
      try {
        await recipeAPI.recordView(id, timeSpent);
        console.log(`Temps intermédiaire enregistré: ${timeSpent} secondes`);
      } catch (error) {
        console.error('Erreur lors de l\'enregistrement du temps intermédiaire:', error);
      }
    }
  };

  const fetchRecipe = async () => {
    try {
      setLoading(true);
      const data = await recipeAPI.getRecipe(id);
      setRecipe(data);
      
      // Extraire le lien YouTube si présent
      extractYoutubeLink(data);
      
      // Vérifier si la recette est déjà likée
      if (authAPI.isAuthenticated()) {
        try {
          const profile = await userAPI.getProfile();
          const likedRecipes = profile.preferences?.liked_recipes || [];
          setIsLiked(likedRecipes.includes(id.toString()));
        } catch (err) {
          console.warn('Impossible de vérifier les likes:', err);
        }
      }
      
      // Charger les recettes similaires avec une limite de 10
      const similar = await recipeAPI.getSimilarRecipes([id]);
      setSimilarRecipes(similar);
    } catch (err) {
      setError('Impossible de charger la recette');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour extraire le lien YouTube des données de la recette
  const extractYoutubeLink = (recipeData) => {
    // Vérifier si le lien YouTube est dans les données de la recette
    if (recipeData.youtube) {
      setYoutubeLink(recipeData.youtube);
    } 
    // Vérifier si le lien est dans les instructions
    else if (recipeData.instructions) {
      const youtubeRegex = /(https?:\/\/(?:www\.)?youtube\.com\/watch\?v=[\w-]+|https?:\/\/(?:www\.)?youtu\.be\/[\w-]+)/gi;
      const match = recipeData.instructions.match(youtubeRegex);
      if (match && match[0]) {
        setYoutubeLink(match[0]);
      }
    }
    // Vérifier si le lien est dans un champ spécifique
    else if (recipeData.source && recipeData.source.includes('youtube')) {
      setYoutubeLink(recipeData.source);
    }
  };

  const handleLike = async () => {
    if (!authAPI.isAuthenticated()) {
      navigate('/login');
      return;
    }

    try {
      await recipeAPI.likeRecipe(id, isLiked ? 'unlike' : 'like');
      setIsLiked(!isLiked);
      
      // Afficher une notification
      if (!isLiked) {
        alert('Recette ajoutée à vos favoris !');
      } else {
        alert('Recette retirée de vos favoris.');
      }
    } catch (error) {
      console.error('Error liking recipe:', error);
      alert('Erreur lors de la mise à jour des favoris');
    }
  };

  const handleBack = () => {
    navigate(-1);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: recipe.name,
        text: `Découvrez cette recette: ${recipe.name}`,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Lien copié dans le presse-papier !');
    }
  };

  // Enregistrement périodique toutes les 30 secondes
  useEffect(() => {
    if (!authAPI.isAuthenticated() || !recipe) return;
    
    const interval = setInterval(recordTimePeriodically, 30000); // Toutes les 30 secondes
    
    return () => {
      clearInterval(interval);
    };
  }, [recipe]);

  if (loading) {
    return (
      <Container className="flex justify-center items-center h-64">
        <CircularProgress />
      </Container>
    );
  }

  if (error || !recipe) {
    return (
      <Container>
        <Alert severity="error" className="my-8">
          {error || 'Recette non trouvée'}
        </Alert>
        <Button
          startIcon={<ArrowBack />}
          onClick={handleBack}
          className="btn-secondary"
        >
          Retour
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" className="py-8">
      {/* Boutons d'action */}
      <Box display="flex" justifyContent="space-between" mb={4}>
        <Button
          startIcon={<ArrowBack />}
          onClick={handleBack}
          className="btn-secondary"
        >
          Retour
        </Button>
        
        <Box display="flex" gap={2}>
          <IconButton onClick={handleShare}>
            <Share />
          </IconButton>
          <Button
            startIcon={isLiked ? <Favorite /> : <FavoriteBorder />}
            onClick={handleLike}
            color={isLiked ? "error" : "inherit"}
            className={isLiked ? "text-red-600" : ""}
            variant={isLiked ? "contained" : "outlined"}
          >
            {isLiked ? 'Aimé' : 'J\'aime'}
          </Button>
        </Box>
      </Box>

      {/* Image et informations principales */}
      <Grid container spacing={4}>
        <Grid item xs={12} md={8}>
          <Paper elevation={3} className="overflow-hidden">
            {recipe.thumbnail && (
              <img
                src={recipe.thumbnail}
                alt={recipe.name}
                className="w-full h-96 object-cover"
                onError={(e) => {
                  e.target.src = 'https://via.placeholder.com/400x300?text=Recette';
                }}
              />
            )}
            <Box p={4}>
              <Typography variant="h3" gutterBottom>
                {recipe.name}
              </Typography>
              
              <Box display="flex" flexWrap="wrap" gap={2} mb={3}>
                <Chip
                  icon={<LocalDining />}
                  label={recipe.category}
                  color="primary"
                />
                <Chip
                  icon={<Restaurant />}
                  label={recipe.area}
                  color="secondary"
                />
              
                <Box display="flex" alignItems="center" title="Temps passé sur cette page">
                  <Timer sx={{ mr: 1, color: 'text.secondary' }} />
                  <Typography variant="body2" color="textSecondary">
                    {viewTimer}s
                  </Typography>
                </Box>
              </Box>

              {/* Lien YouTube */}
              {youtubeLink && (
                <Box mb={4} p={2} bgcolor="#f5f5f5" borderRadius={2}>
                  <Typography variant="h6" gutterBottom className="flex items-center">
                    <YouTube sx={{ mr: 2, color: 'red' }} />
                    Vidéo YouTube de la recette
                  </Typography>
                  <Link
                    href={youtubeLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      textDecoration: 'none',
                      color: 'primary.main',
                      '&:hover': {
                        color: 'primary.dark',
                        textDecoration: 'underline'
                      }
                    }}
                  >
                    <YouTube sx={{ mr: 1 }} />
                    Voir la vidéo de préparation sur YouTube
                  </Link>
                  <Typography variant="caption" display="block" color="textSecondary" sx={{ mt: 1 }}>
                    Cette vidéo vous montre comment préparer cette recette étape par étape
                  </Typography>
                </Box>
              )}

              {/* Note utilisateur */}
              <Box mb={4}>
                <Typography variant="h6" gutterBottom>
                  Votre note
                </Typography>
                <Rating
                  value={userRating}
                  onChange={(event, newValue) => {
                    setUserRating(newValue);
                    // TODO: Enregistrer la note dans l'API
                    alert('Note enregistrée !');
                  }}
                  size="large"
                />
              </Box>

              {/* Tags */}
              {recipe.tags && recipe.tags.length > 0 && (
                <Box mb={4}>
                  <Typography variant="h6" gutterBottom>
                    Tags
                  </Typography>
                  <Box display="flex" flexWrap="wrap" gap={1}>
                    {recipe.tags.map((tag, index) => (
                      <Chip
                        key={index}
                        label={tag}
                        variant="outlined"
                        size="small"
                      />
                    ))}
                  </Box>
                </Box>
              )}
            </Box>
          </Paper>
        </Grid>

        {/* Ingrédients */}
        <Grid item xs={12} md={4}>
          <Paper elevation={3} className="p-4 sticky top-4">
            <Typography variant="h5" gutterBottom className="flex items-center">
              <ShoppingCart sx={{ mr: 2 }} />
              Ingrédients
            </Typography>
            <Divider sx={{ my: 2 }} />
            <List>
              {recipe.ingredients && recipe.ingredients.length > 0 ? (
                recipe.ingredients.map((ingredient, index) => (
                  <ListItem key={index} disablePadding sx={{ py: 0.5 }}>
                    <ListItemIcon sx={{ minWidth: '24px' }}>
                      <Box width={6} height={6} borderRadius="50%" bgcolor="primary.main" />
                    </ListItemIcon>
                    <ListItemText 
                      primary={ingredient} 
                      primaryTypographyProps={{ fontSize: '0.9rem' }}
                    />
                  </ListItem>
                ))
              ) : (
                <Typography variant="body2" color="textSecondary">
                  Aucun ingrédient listé
                </Typography>
              )}
            </List>
          </Paper>
        </Grid>

        {/* Instructions */}
        <Grid item xs={12}>
          <Paper elevation={3} className="p-6">
            <Typography variant="h4" gutterBottom>
              Instructions
            </Typography>
            <Divider sx={{ mb: 4 }} />
            <Typography variant="body1" className="whitespace-pre-line">
              {recipe.instructions || "Aucune instruction disponible pour cette recette."}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Recettes similaires - MODIFIÉ: 10 au lieu de 4 */}
      {similarRecipes.length > 0 && (
        <Box mt={8}>
          <Typography variant="h4" gutterBottom>
            Recettes similaires 
          </Typography>
          <Grid container spacing={3}>
            {similarRecipes.slice(0, 10).map((similarRecipe, index) => ( // Changé de 4 à 10
              <Grid item xs={12} sm={6} md={3} key={index}>
                <Paper
                  elevation={2}
                  className="p-4 cursor-pointer hover:shadow-lg transition-shadow h-full"
                  onClick={() => {
                    // Enregistrer le temps avant de naviguer
                    stopTimeTracking();
                    navigate(`/recipe/${similarRecipe.id}`);
                  }}
                >
                  {similarRecipe.thumbnail && (
                    <img
                      src={similarRecipe.thumbnail}
                      alt={similarRecipe.name}
                      className="w-full h-32 object-cover rounded mb-3"
                      onError={(e) => {
                        e.target.src = 'https://via.placeholder.com/200x150?text=Recette';
                      }}
                    />
                  )}
                  <Typography variant="h6" noWrap>
                    {similarRecipe.name}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    {similarRecipe.category} • {similarRecipe.area}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}
    </Container>
  );
};

export default RecipeDetail;