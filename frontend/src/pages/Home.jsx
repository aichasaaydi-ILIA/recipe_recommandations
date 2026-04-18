// src/pages/Home.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircularProgress } from "@mui/material";
import api from "../services/api"; 


import {
  Container,
  Grid,
  Typography,
  Button,
  Paper,
  Alert,
  Box,
  Chip,
  LinearProgress,
  Snackbar
} from '@mui/material';
import {
  Restaurant,
  TrendingUp,
  Favorite,
  Timer,
  Update,
  RestaurantMenu,
  Visibility
} from '@mui/icons-material';
import RecipeList from '../components/RecipeList';
import { authAPI, userAPI, recipeAPI } from '../services/api';

const Home = () => {
  const [userProfile, setUserProfile] = useState(null);
  const [stats, setStats] = useState({
    likedRecipes: 0,
    timeSpentMinutes: 0,
    timeSpentHours: 0,
    recommendations: 0,
    uniqueRecipesViewed: 0,
    profileVectorExists: false,
    profileVectorSize: 0
  });
  const [showQuestionnaire, setShowQuestionnaire] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });
  const navigate = useNavigate();

  useEffect(() => {
    fetchUserProfile();
    
    // Rafraîchir automatiquement toutes les 30 secondes
    const interval = setInterval(() => {
      if (authAPI.isAuthenticated() && !refreshing) {
        fetchUserProfile(false); // Rafraîchissement silencieux
      }
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const fetchUserProfile = async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      }
      
      const profile = await userAPI.getProfile();
      setUserProfile(profile);
      
      // Récupérer les statistiques détaillées
      try {
        const statsData = await userAPI.getStats();
        setStats({
          likedRecipes: statsData.liked_recipes_count || 0,
          timeSpentMinutes: statsData.total_time_spent_minutes || 0,
          timeSpentHours: statsData.total_time_spent_hours || 0,
          uniqueRecipesViewed: statsData.unique_recipes_viewed || 0,
          profileVectorExists: statsData.profile_vector_exists || false,
          profileVectorSize: statsData.profile_vector_size || 0,
          recommendations: Math.min((statsData.liked_recipes_count || 0) * 5 + (statsData.unique_recipes_viewed || 0) * 3, 50)
        });
      } catch (statsError) {
        console.warn('Erreur statistiques:', statsError);
        // Fallback aux anciennes statistiques
        const likedCount = profile.preferences?.liked_recipes?.length || 0;
        const timeSpent = Object.values(profile.preferences?.time_spent || {}).reduce((a, b) => a + b, 0);
        const uniqueViewed = Object.keys(profile.preferences?.time_spent || {}).length;
        
        setStats({
          likedRecipes: likedCount,
          timeSpentMinutes: Math.round(timeSpent / 60),
          timeSpentHours: (timeSpent / 3600).toFixed(1),
          uniqueRecipesViewed: uniqueViewed,
          profileVectorExists: !!profile.preferences?.profile_vector,
          profileVectorSize: profile.preferences?.profile_vector?.length || 0,
          recommendations: likedCount * 5 + uniqueViewed * 3
        });
      }

      // Vérifier si c'est la première connexion
      if (profile.first_login) {
        setShowQuestionnaire(true);
      }
      
      if (showLoading) {
        setLoading(false);
        setRefreshing(false);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      setSnackbar({
        open: true,
        message: 'Erreur lors du chargement du profil',
        severity: 'error'
      });
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchUserProfile();
    setSnackbar({
      open: true,
      message: 'Profil rafraîchi avec succès',
      severity: 'success'
    });
  };

  const handleQuestionnaireComplete = () => {
    setShowQuestionnaire(false);
    fetchUserProfile();
  };

  const handleQuickActions = (action) => {
    switch (action) {
      case 'search':
        navigate('/search');
        break;
      case 'favorites':
        navigate('/favorites');
        break;
      case 'profile':
        navigate('/profile');
        break;
      case 'refresh':
        handleRefresh();
        break;
      default:
        break;
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  if (!authAPI.isAuthenticated()) {
    return (
      <Container maxWidth="lg" className="py-8">
        <Paper elevation={3} className="p-8 text-center">
          <Restaurant sx={{ fontSize: 80, color: '#4f46e5', mb: 2 }} />
          <Typography variant="h3" gutterBottom className="text-gray-800">
            Bienvenue sur Recipe Recommender
          </Typography>
          <Typography variant="h6" paragraph className="text-gray-600 mb-6">
            Découvrez des recettes personnalisées selon vos goûts et votre historique
          </Typography>
          <Box display="flex" justifyContent="center" gap={2}>
            <Button
              variant="contained"
              size="large"
              onClick={() => navigate('/login')}
              className="btn-primary"
            >
              Se connecter
            </Button>
            <Button
              variant="outlined"
              size="large"
              onClick={() => navigate('/signup')}
              className="btn-secondary"
            >
              S'inscrire
            </Button>
          </Box>
        </Paper>
      </Container>
    );
  }

  if (showQuestionnaire) {
    navigate('/questionnaire');
    return null;
  }

  if (loading && !refreshing) {
    return (
      <Container maxWidth="lg" className="py-8">
        <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" height="50vh">
          <CircularProgress size={60} />
          <Typography variant="h6" className="mt-4 text-gray-600">
            Chargement de votre profil...
          </Typography>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" className="py-8">
      {/* En-tête avec statistiques */}
      <Paper elevation={2} className="p-6 mb-8 bg-gradient-to-r from-blue-50 to-purple-50">
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" className="text-gray-800">
            Votre activité
          </Typography>
          <Button
            size="small"
            startIcon={<Update />}
            onClick={handleRefresh}
            disabled={refreshing}
            variant="outlined"
          >
            {refreshing ? 'Rafraîchissement...' : 'Rafraîchir'}
          </Button>
        </Box>
        
        {refreshing && <LinearProgress sx={{ mb: 3 }} />}
        
        <Grid container spacing={3}>
          <Grid item xs={12} sm={6} md={3}>
            <Paper elevation={0} className="p-4 text-center bg-white/50">
              <Box display="flex" alignItems="center" justifyContent="center" mb={1}>
                <Favorite color="primary" sx={{ fontSize: 30 }} />
              </Box>
              <Typography variant="h6" color="textSecondary">
                Recettes aimées
              </Typography>
              <Typography variant="h3" className="text-blue-600 font-bold">
                {stats.likedRecipes}
              </Typography>
            </Paper>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Paper elevation={0} className="p-4 text-center bg-white/50">
              <Box display="flex" alignItems="center" justifyContent="center" mb={1}>
                <Timer color="primary" sx={{ fontSize: 30 }} />
              </Box>
              <Typography variant="h6" color="textSecondary">
                Temps total
              </Typography>
              <Typography variant="h3" className="text-purple-600 font-bold">
                {stats.timeSpentMinutes}m
              </Typography>
              <Typography variant="caption" color="textSecondary">
                ({stats.timeSpentHours}h)
              </Typography>
            </Paper>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Paper elevation={0} className="p-4 text-center bg-white/50">
              <Box display="flex" alignItems="center" justifyContent="center" mb={1}>
                <Visibility color="primary" sx={{ fontSize: 30 }} />
              </Box>
              <Typography variant="h6" color="textSecondary">
                Recettes vues
              </Typography>
              <Typography variant="h3" className="text-green-600 font-bold">
                {stats.uniqueRecipesViewed}
              </Typography>
            </Paper>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Paper elevation={0} className="p-4 text-center bg-white/50">
              <Box display="flex" alignItems="center" justifyContent="center" mb={1}>
                <TrendingUp color="primary" sx={{ fontSize: 30 }} />
              </Box>
              <Typography variant="h6" color="textSecondary">
                Recommandations
              </Typography>
              <Typography variant="h3" className="text-orange-600 font-bold">
                {stats.recommendations}+
              </Typography>
            </Paper>
          </Grid>
        </Grid>
        
        {/* Indicateur de profil vectoriel */}
        {stats.profileVectorExists && (
          <Box mt={3} pt={3} borderTop="1px solid #e0e0e0">
            <Box display="flex" alignItems="center" justifyContent="space-between">
              <Box display="flex" alignItems="center">
                <RestaurantMenu color="primary" sx={{ mr: 1 }} />
                <Typography variant="body2" color="textSecondary">
                  Profil vectoriel: {stats.profileVectorSize} dimensions
                </Typography>
              </Box>
              {userProfile?.preferences?.vector_last_updated && (
                <Typography variant="caption" color="textSecondary">
                  Mis à jour: {new Date(userProfile.preferences.vector_last_updated).toLocaleDateString()}
                </Typography>
              )}
            </Box>
            {stats.profileVectorSize > 0 && (
              <LinearProgress 
                variant="determinate" 
                value={Math.min((stats.likedRecipes + stats.uniqueRecipesViewed) * 10, 100)}
                sx={{ mt: 1, height: 6, borderRadius: 3 }}
              />
            )}
          </Box>
        )}
      </Paper>




{userProfile?.preferences?.profile_vector && (
  <Paper elevation={1} className="p-4 mb-6">
    <Box display="flex" alignItems="center" justifyContent="space-between">
      {userProfile.preferences.vector_last_updated && (
        <Typography variant="caption" color="textSecondary">
          Mis à jour: {new Date(userProfile.preferences.vector_last_updated).toLocaleString()}
        </Typography>
      )}
    </Box>
    <Button
      variant="outlined"
      size="small"
      onClick={async () => {
        try {
          // Endpoint de débogage
          await api.post('/users/debug/force-update-profile');
          alert('Profil forcément mis à jour !');
          fetchUserProfile();
        } catch (error) {
          console.error('Erreur:', error);
          alert('Erreur lors de la mise à jour');
        }
      }}
      className="mt-2"
    >
      Nouvelle recommandations selon votre goûts
    </Button>
  </Paper>
)}





      {/* Préférences rapides */}
      {userProfile?.preferences && (
        <Paper elevation={2} className="p-6 mb-8">
          <Typography variant="h6" gutterBottom className="text-gray-700">
            Vos préférences
          </Typography>
          <Box display="flex" flexWrap="wrap" gap={1} mb={2}>
            {userProfile.preferences.categories?.slice(0, 3).map((cat, idx) => (
              <Chip key={idx} label={cat} color="primary" size="small" />
            ))}
            {userProfile.preferences.areas?.slice(0, 2).map((area, idx) => (
              <Chip key={idx} label={area} color="secondary" size="small" />
            ))}
            {userProfile.preferences.tags?.slice(0, 2).map((tag, idx) => (
              <Chip key={idx} label={tag} variant="outlined" size="small" />
            ))}
          </Box>
          {!stats.profileVectorExists && stats.likedRecipes > 0 && (
            <Alert severity="info" sx={{ mt: 2 }} className="text-sm">
              Votre profil vectoriel est en cours de calcul. Il sera disponible après votre prochaine interaction.
            </Alert>
          )}
        </Paper>
      )}



      {/* Actions rapides */}
      <Grid container spacing={2} className="mb-8">
        <Grid item xs={12} sm={6} md={3}>
          <Button
            fullWidth
            variant="contained"
            onClick={() => handleQuickActions('search')}
            className="btn-primary h-16"
            size="large"
          >
            Rechercher des recettes
          </Button>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Button
            fullWidth
            variant="outlined"
            onClick={() => handleQuickActions('favorites')}
            className="btn-secondary h-16"
            size="large"
          >
            Mes favoris ({stats.likedRecipes})
          </Button>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Button
            fullWidth
            variant="outlined"
            onClick={() => handleQuickActions('profile')}
            className="btn-secondary h-16"
            size="large"
          >
            Modifier mon profil
          </Button>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Button
            fullWidth
            variant="outlined"
            onClick={() => handleQuickActions('refresh')}
            disabled={refreshing}
            className="btn-secondary h-16"
            size="large"
          >
            {refreshing ? 'Rafraîchissement...' : 'Actualiser'}
          </Button>
        </Grid>
      </Grid>

      {/* Recommandations */}
      <RecipeList title="Vos recommandations personnalisées" />

      {/* Conseils */}
      <Alert severity="info" className="mt-8">
        <Typography variant="body2">
          <strong>Comment améliorer vos recommandations :</strong>
        </Typography>
        <ul className="mt-2 ml-4 list-disc">
          <li>Passez du temps sur les recettes qui vous intéressent</li>
          <li>Ajoutez des recettes à vos favoris</li>
          <li>Explorez différentes catégories de recettes</li>
          <li>Le système apprend automatiquement de vos préférences</li>
        </ul>
      </Alert>

      {/* Snackbar pour les notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={handleCloseSnackbar}
        message={snackbar.message}
        severity={snackbar.severity}
      />
    </Container>
  );
};

export default Home;