// src/pages/Search.jsx
import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Container,
  Grid,
  TextField,
  Paper,
  Typography,
  Box,
  Chip,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  IconButton
} from '@mui/material';
import {
  Search as SearchIcon,
  Clear,
  FilterList,
  Restaurant,
  AccessTime,
  TrendingUp,
  Favorite,
  ArrowBack
} from '@mui/icons-material';
import RecipeCard from '../components/RecipeCard';
import { recipeAPI } from '../services/api';

const Search = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const searchParams = new URLSearchParams(location.search);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  
  // Données pour les filtres
  const categories = [
    'Dessert', 'Main Course', 'Seafood', 'Vegetarian', 'Vegan',
    'Breakfast', 'Snack', 'Side Dish', 'Appetizer', 'Beverage'
  ];

  // Fonction pour appliquer les suggestions depuis les favoris
  const applySuggestionsFromFavorites = () => {
    const fromFavorites = searchParams.get('fromFavorites') === 'true';
    const suggestedCategory = searchParams.get('suggestedCategory');
    const suggestedQuery = searchParams.get('suggestedQuery');
    const favoritesCount = parseInt(searchParams.get('favoritesCount') || '0');

    if (fromFavorites) {
      // Afficher un message spécial
      setSnackbar({
        open: true,
        message: `Basé sur vos ${favoritesCount} recettes favorites`,
        severity: 'info'
      });

      // Pré-remplir les champs de suggestion
      if (suggestedQuery) {
        setSearchQuery(suggestedQuery);
      }

      if (suggestedCategory) {
        const categories = suggestedCategory.split(',');
        if (categories.length > 0) {
          setCategory(categories[0]);
          
          // Ajouter des suggestions visuelles
          setTimeout(() => {
            setSnackbar({
              open: true,
              message: `Suggestions: Essayez ${categories.slice(0, 2).join(' ou ')}`,
              severity: 'info'
            });
          }, 1000);
        }
      }
    }
  };

  // État pour le snackbar
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'info'
  });

  const handleSearch = async (e) => {
    e?.preventDefault();
    setLoading(true);
    setError('');

    try {
      const params = {};
      if (searchQuery) params.q = searchQuery;
      if (category) params.category = category;

      const data = await recipeAPI.searchRecipes(params);
      setResults(data.results || data);
    } catch (err) {
      console.error('Erreur de recherche:', err);
      setError('Erreur lors de la recherche des recettes');
    } finally {
      setLoading(false);
    }
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setCategory('');
    setResults([]);
  };

  // Appliquer les suggestions au chargement
  useEffect(() => {
    applySuggestionsFromFavorites();
    // Faire une recherche initiale
    handleSearch();
  }, [location.search]);

  // Recherche rapide par catégorie
  const quickSearch = (value) => {
    setCategory(value);
    setSearchQuery(value);
    setTimeout(() => handleSearch(), 100);
  };

  return (
    <Container maxWidth="lg" className="py-8">
      {/* Snackbar pour les notifications */}
      {snackbar.open && (
        <Alert 
          severity={snackbar.severity} 
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          sx={{ mb: 3 }}
        >
          {snackbar.message}
        </Alert>
      )}

      {/* En-tête avec bouton retour si vient des favoris */}
      <Paper elevation={2} className="p-6 mb-8 bg-gradient-to-r from-blue-50 to-indigo-50">
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          {searchParams.get('fromFavorites') === 'true' && (
            <Button
              startIcon={<ArrowBack />}
              onClick={() => navigate('/favorites')}
              variant="outlined"
              size="small"
            >
              Retour aux favoris
            </Button>
          )}
          <Box flexGrow={1} textAlign="center">
            <Typography variant="h3" gutterBottom className="text-gray-800 font-bold">
              <SearchIcon className="mr-3" />
              Recherche de recettes
            </Typography>
            {searchParams.get('fromFavorites') === 'true' && (
              <Typography variant="body1" color="primary" className="font-semibold">
                ✨ Recherche intelligente basée sur vos favoris
              </Typography>
            )}
          </Box>
        </Box>
        <Typography variant="body1" color="textSecondary">
          Trouvez la recette parfaite selon vos critères
        </Typography>
      </Paper>

      {/* Suggestions rapides si vient des favoris */}
      {searchParams.get('fromFavorites') === 'true' && (
        <Paper elevation={1} className="p-4 mb-6 bg-gradient-to-r from-yellow-50 to-orange-50">
          <Typography variant="h6" gutterBottom className="flex items-center">
            <Favorite sx={{ mr: 2, color: 'error.main' }} />
            Suggestions basées sur vos favoris
          </Typography>
          <Grid container spacing={2}>
            {searchParams.get('suggestedCategory') && (
              searchParams.get('suggestedCategory').split(',').slice(0, 3).map((cat, index) => (
                <Grid item key={index}>
                  <Chip
                    label={`Catégorie: ${cat}`}
                    onClick={() => quickSearch(cat)}
                    color="primary"
                    variant="outlined"
                    clickable
                  />
                </Grid>
              ))
            )}
          </Grid>
        </Paper>
      )}

      {/* Barre de recherche principale */}
      <Paper elevation={2} className="p-6 mb-6">
        <form onSubmit={handleSearch}>
          <Box display="flex" gap={2} alignItems="center">
            <TextField
              fullWidth
              variant="outlined"
              placeholder={
                searchParams.get('fromFavorites') === 'true' 
                  ? "Rechercher des recettes similaires à vos favoris..." 
                  : "Rechercher une recette, un ingrédient..."
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              InputProps={{
                startAdornment: <SearchIcon color="action" sx={{ mr: 1 }} />
              }}
              size="large"
            />
            <Button
              type="submit"
              variant="contained"
              size="large"
              className="btn-primary"
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SearchIcon />}
            >
              {loading ? 'Recherche...' : 'Rechercher'}
            </Button>
            <IconButton
              onClick={() => setShowFilters(!showFilters)}
              color={showFilters ? "primary" : "default"}
              size="large"
            >
              <FilterList />
            </IconButton>
          </Box>
        </form>

        {/* Filtres avancés */}
        {showFilters && (
          <Box mt={4} className="border-t pt-4">
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel>Catégorie</InputLabel>
                  <Select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    label="Catégorie"
                  >
                    <MenuItem value="">Toutes les catégories</MenuItem>
                    {categories.map((cat) => (
                      <MenuItem key={cat} value={cat}>
                        {cat}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12}>
                <Box display="flex" justifyContent="space-between">
                  <Button
                    onClick={handleClearFilters}
                    startIcon={<Clear />}
                    variant="outlined"
                  >
                    Effacer tous les filtres
                  </Button>
                  <Button
                    onClick={handleSearch}
                    variant="contained"
                    className="btn-primary"
                  >
                    Appliquer les filtres
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </Box>
        )}
      </Paper>

      {/* Tags actifs */}
      {category && (
        <Paper elevation={1} className="p-4 mb-6">
          <Typography variant="subtitle1" gutterBottom>
            Filtres actifs:
          </Typography>
          <Box display="flex" flexWrap="wrap" gap={1}>
            {category && (
              <Chip
                label={`Catégorie: ${category}`}
                onDelete={() => setCategory('')}
                color="primary"
              />
            )}
            {category && (
              <Chip
                label="Tout effacer"
                onClick={handleClearFilters}
                variant="outlined"
                color="error"
              />
            )}
          </Box>
        </Paper>
      )}

      {/* Résultats */}
      {error && (
        <Alert severity="error" className="mb-6">
          {error}
        </Alert>
      )}

      {loading ? (
        <Box display="flex" justifyContent="center" className="py-12">
          <CircularProgress size={60} />
        </Box>
      ) : results.length > 0 ? (
        <>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <Typography variant="h5">
              {results.length} recette{results.length > 1 ? 's' : ''} trouvée{results.length > 1 ? 's' : ''}
            </Typography>
            <Button
              variant="outlined"
              startIcon={<TrendingUp />}
              onClick={() => {
                // Trier par popularité
                const sorted = [...results].sort((a, b) => 
                  (b.score || 0) - (a.score || 0)
                );
                setResults(sorted);
              }}
            >
              Trier par pertinence
            </Button>
          </Box>

          <Grid container spacing={3}>
            {results.map((recipe, index) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={index}>
                <RecipeCard recipe={recipe} showSimilar={false} />
              </Grid>
            ))}
          </Grid>
        </>
      ) : !loading && (
        <Paper elevation={1} className="p-12 text-center">
          <Restaurant sx={{ fontSize: 80, color: 'text.secondary', mb: 3 }} />
          <Typography variant="h5" gutterBottom>
            Aucune recette trouvée
          </Typography>
          <Typography variant="body1" color="textSecondary" paragraph>
            Essayez de modifier vos critères de recherche
          </Typography>
          <Button
            variant="contained"
            onClick={handleClearFilters}
            className="btn-primary"
          >
            Effacer tous les filtres
          </Button>
        </Paper>
      )}

      {/* Suggestions */}
      {!loading && results.length === 0 && (
        <Box mt={8}>
          <Typography variant="h6" gutterBottom>
            Suggestions de recherche
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={6} sm={3}>
              <Button
                fullWidth
                variant="outlined"
                onClick={() => {
                  setCategory('Main Course');
                  handleSearch();
                }}
                startIcon={<Restaurant />}
              >
                Plats principaux
              </Button>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Button
                fullWidth
                variant="outlined"
                onClick={() => {
                  setCategory('Dessert');
                  handleSearch();
                }}
                startIcon={<Restaurant />}
              >
                Desserts
              </Button>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Button
                fullWidth
                variant="outlined"
                onClick={() => {
                  setCategory('Breakfast');
                  handleSearch();
                }}
                startIcon={<Restaurant />}
              >
                Petit-déjeuner
              </Button>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Button
                fullWidth
                variant="outlined"
                onClick={() => {
                  setCategory('Vegetarian');
                  handleSearch();
                }}
                startIcon={<Restaurant />}
              >
                Végétarien
              </Button>
            </Grid>
          </Grid>
        </Box>
      )}
    </Container>
  );
};

export default Search;