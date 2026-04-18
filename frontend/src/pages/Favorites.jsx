// src/pages/Favorites.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Button,
  Alert,
  CircularProgress,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Snackbar,
  Checkbox,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  Divider,
  TextField,
  Tooltip,
  Badge
} from '@mui/material';
import {
  Favorite,
  Delete,
  Restaurant,
  AccessTime,
  Category,
  Public,
  Share,
  PlaylistAdd,
  FilterList,
  Sort,
  Search as SearchIcon,
  Refresh,
  Timer,
  ShoppingCart,
  CheckCircle,
  Cancel,
  Print,
  Download,
  ClearAll,
  ExpandMore,
  ExpandLess,
  Add,
  Remove,
  Edit,
  Save
} from '@mui/icons-material';
import RecipeCard from '../components/RecipeCard';
import { authAPI, userAPI, recipeAPI } from '../services/api';
import useFavorites from '../hooks/useFavorites';

const Favorites = () => {
  const navigate = useNavigate();
  
  // Utiliser le hook personnalisé pour les favoris
  const { 
    favorites, 
    loading, 
    error, 
    refreshFavorites,
    setFavorites 
  } = useFavorites();
  
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [recipeToDelete, setRecipeToDelete] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'info' });
  const [stats, setStats] = useState({
    totalTimeSpent: 0,
    averageTime: 0,
    categories: 0,
    areas: 0
  });
  
  // États pour la liste de courses sophistiquée
  const [shoppingListOpen, setShoppingListOpen] = useState(false);
  const [shoppingList, setShoppingList] = useState([]);
  const [groupedByCategory, setGroupedByCategory] = useState(false);
  const [showChecked, setShowChecked] = useState(true);
  const [editedItems, setEditedItems] = useState({});
  const [newItem, setNewItem] = useState('');
  const [newItemQuantity, setNewItemQuantity] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('Divers');

  // Fonction pour naviguer vers la recherche avec les préférences
  const navigateToSearch = () => {
    // Extraire les catégories et aires uniques des favoris
    const uniqueCategories = [...new Set(favorites.map(recipe => recipe.category).filter(Boolean))];
    const uniqueAreas = [...new Set(favorites.map(recipe => recipe.area).filter(Boolean))];
    
    // Créer un objet avec les paramètres de recherche
    const searchParams = new URLSearchParams();
    
    // Ajouter une suggestion de recherche basée sur les favoris
    if (favorites.length > 0) {
      // Prendre les 3 premières catégories les plus courantes
      const categoryCounts = favorites.reduce((acc, recipe) => {
        if (recipe.category) {
          acc[recipe.category] = (acc[recipe.category] || 0) + 1;
        }
        return acc;
      }, {});
      
      const topCategories = Object.entries(categoryCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([cat]) => cat);
      
      if (topCategories.length > 0) {
        searchParams.append('suggestedCategory', topCategories.join(','));
      }
      
      // Prendre les 3 premières aires les plus courantes
      const areaCounts = favorites.reduce((acc, recipe) => {
        if (recipe.area) {
          acc[recipe.area] = (acc[recipe.area] || 0) + 1;
        }
        return acc;
      }, {});
      
      const topAreas = Object.entries(areaCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([area]) => area);
      
      if (topAreas.length > 0) {
        searchParams.append('suggestedArea', topAreas.join(','));
      }
      
      // Créer une suggestion de recherche textuelle
      const commonWords = [];
      if (topCategories.length > 0) commonWords.push(...topCategories);
      if (topAreas.length > 0) commonWords.push(...topAreas);
      
      if (commonWords.length > 0) {
        searchParams.append('suggestedQuery', commonWords.join(' '));
      }
      
      // Passer le nombre de favoris
      searchParams.append('fromFavorites', 'true');
      searchParams.append('favoritesCount', favorites.length.toString());
    }
    
    // Naviguer vers la page de recherche avec les paramètres
    navigate(`/search?${searchParams.toString()}`);
  };

  // Fonction pour rafraîchir les statistiques
  const refreshStats = async () => {
    try {
      const profile = await userAPI.getProfile();
      const timeSpent = profile.preferences?.time_spent || {};
      
      // Mettre à jour les favoris avec le temps
      setFavorites(prev => prev.map(recipe => ({
        ...recipe,
        timeSpent: timeSpent[recipe.id] || 0
      })));
      
      // Recalculer les statistiques à partir des favoris actuels
      const currentFavorites = favorites.map(recipe => ({
        ...recipe,
        timeSpent: timeSpent[recipe.id] || 0
      }));
      
      const favoriteTimes = currentFavorites.map(recipe => recipe.timeSpent);
      const totalTime = favoriteTimes.reduce((a, b) => a + b, 0);
      const avgTime = currentFavorites.length > 0 ? totalTime / currentFavorites.length : 0;
      
      const uniqueCategories = [...new Set(currentFavorites.map(r => r.category))].filter(Boolean);
      const uniqueAreas = [...new Set(currentFavorites.map(r => r.area))].filter(Boolean);
      
      setStats({
        totalTimeSpent: Math.round(totalTime / 60),
        averageTime: Math.round(avgTime / 60),
        categories: uniqueCategories.length,
        areas: uniqueAreas.length
      });
    } catch (err) {
      console.warn('Erreur lors du rafraîchissement des statistiques:', err);
    }
  };

  // Charger les statistiques de temps
  useEffect(() => {
    if (favorites.length > 0) {
      refreshStats();
    } else {
      setStats({
        totalTimeSpent: 0,
        averageTime: 0,
        categories: 0,
        areas: 0
      });
    }
  }, [favorites.length]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshFavorites();
    setRefreshing(false);
    
    setSnackbar({
      open: true,
      message: 'Favoris rafraîchis avec succès',
      severity: 'success'
    });
  };

  const handleRemoveFavorite = async (recipeId) => {
    try {
      // Appeler l'API pour retirer des favoris
      await recipeAPI.likeRecipe(recipeId, 'unlike');
      
      // Mettre à jour l'état local en retirant la recette
      setFavorites(prev => prev.filter(recipe => recipe.id !== recipeId));
      setDeleteDialog(false);
      setRecipeToDelete(null);
      
      // Rafraîchir les statistiques après suppression
      refreshStats();
      
      setSnackbar({
        open: true,
        message: 'Recette retirée des favoris',
        severity: 'success'
      });
      
    } catch (err) {
      console.error('Erreur lors de la suppression:', err);
      setSnackbar({
        open: true,
        message: 'Erreur lors de la suppression de la recette',
        severity: 'error'
      });
    }
  };

  const confirmDelete = (recipe) => {
    setRecipeToDelete(recipe);
    setDeleteDialog(true);
  };

  // Fonction appelée quand une recette est likée/délikée depuis RecipeCard
  const handleLikeUpdate = (recipeId, isLiked) => {
    if (!isLiked) {
      // Si la recette est délikée, la retirer de la liste des favoris
      setFavorites(prev => {
        const newFavorites = prev.filter(recipe => recipe.id !== recipeId);
        console.log(`Recette ${recipeId} retirée, reste ${newFavorites.length} favoris`);
        return newFavorites;
      });
      
      // Rafraîchir les statistiques
      refreshStats();
    } else {
      console.log(`Recette ${recipeId} likée depuis Favorites - cas inattendu`);
    }
  };

  // Fonction pour générer la liste de courses sophistiquée
  const generateShoppingList = () => {
    if (favorites.length === 0) {
      setSnackbar({
        open: true,
        message: 'Aucune recette favorite pour créer une liste de courses',
        severity: 'warning'
      });
      return;
    }
    
    const allIngredients = favorites.flatMap(recipe => 
      Array.isArray(recipe.ingredients) ? recipe.ingredients.map(ing => ({
        name: ing,
        recipe: recipe.name,
        category: recipe.category,
        checked: false,
        quantity: 1
      })) : []
    );
    
    // Regrouper les ingrédients similaires
    const groupedIngredients = {};
    
    allIngredients.forEach(item => {
      // Nettoyer le nom de l'ingrédient
      const cleanName = item.name.toLowerCase().trim();
      
      if (!groupedIngredients[cleanName]) {
        groupedIngredients[cleanName] = {
          id: Math.random().toString(36).substr(2, 9),
          name: item.name,
          originalName: item.name,
          recipes: [item.recipe],
          categories: [item.category],
          checked: false,
          quantity: 1,
          notes: '',
          customCategory: 'Divers'
        };
      } else {
        // Ajouter la recette si pas déjà présente
        if (!groupedIngredients[cleanName].recipes.includes(item.recipe)) {
          groupedIngredients[cleanName].recipes.push(item.recipe);
        }
        // Ajouter la catégorie si pas déjà présente
        if (!groupedIngredients[cleanName].categories.includes(item.category)) {
          groupedIngredients[cleanName].categories.push(item.category);
        }
        // Incrémenter la quantité
        groupedIngredients[cleanName].quantity += 1;
      }
    });
    
    const shoppingListItems = Object.values(groupedIngredients);
    
    // Catégoriser automatiquement
    const categoryKeywords = {
      'Légumes': ['tomate', 'oignon', 'carotte', 'poivron', 'salade', 'épinard', 'courgette', 'aubergine'],
      'Fruits': ['pomme', 'banane', 'orange', 'citron', 'fraise', 'raisin', 'melon'],
      'Viandes': ['poulet', 'boeuf', 'porc', 'agneau', 'steak', 'bacon', 'saucisse'],
      'Poissons': ['poisson', 'saumon', 'thon', 'crevette', 'moule', 'huître'],
      'Produits laitiers': ['lait', 'fromage', 'beurre', 'crème', 'yaourt', 'œuf'],
      'Épicerie': ['riz', 'pâtes', 'farine', 'sucre', 'sel', 'huile', 'vinaigre'],
      'Épices': ['poivre', 'paprika', 'cumin', 'cannelle', 'curcuma', 'basilic']
    };
    
    shoppingListItems.forEach(item => {
      const itemName = item.name.toLowerCase();
      let assignedCategory = 'Divers';
      
      for (const [category, keywords] of Object.entries(categoryKeywords)) {
        if (keywords.some(keyword => itemName.includes(keyword))) {
          assignedCategory = category;
          break;
        }
      }
      
      item.customCategory = assignedCategory;
    });
    
    setShoppingList(shoppingListItems);
    setShoppingListOpen(true);
    
    setSnackbar({
      open: true,
      message: `Liste de courses créée avec ${shoppingListItems.length} ingrédients uniques !`,
      severity: 'success'
    });
  };

  // Fonctions pour manipuler la liste de courses
  const toggleItemChecked = (itemId) => {
    setShoppingList(prev => prev.map(item => 
      item.id === itemId ? { ...item, checked: !item.checked } : item
    ));
  };

  const updateItemQuantity = (itemId, delta) => {
    setShoppingList(prev => prev.map(item => {
      if (item.id === itemId) {
        const newQuantity = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQuantity };
      }
      return item;
    }));
  };

  const removeItem = (itemId) => {
    setShoppingList(prev => prev.filter(item => item.id !== itemId));
  };

  const startEditItem = (itemId, field, value) => {
    setEditedItems(prev => ({
      ...prev,
      [itemId]: { ...prev[itemId], [field]: value }
    }));
  };

  const saveEditItem = (itemId, field) => {
    setShoppingList(prev => prev.map(item => {
      if (item.id === itemId && editedItems[itemId] && editedItems[itemId][field] !== undefined) {
        return { ...item, [field]: editedItems[itemId][field] };
      }
      return item;
    }));
    
    // Effacer l'édition
    setEditedItems(prev => {
      const newEdited = { ...prev };
      if (newEdited[itemId]) {
        delete newEdited[itemId][field];
        if (Object.keys(newEdited[itemId]).length === 0) {
          delete newEdited[itemId];
        }
      }
      return newEdited;
    });
  };

  const addCustomItem = () => {
    if (!newItem.trim()) return;
    
    const newItemObj = {
      id: Math.random().toString(36).substr(2, 9),
      name: newItem,
      originalName: newItem,
      recipes: ['Ajout manuel'],
      categories: [],
      checked: false,
      quantity: newItemQuantity ? parseInt(newItemQuantity) || 1 : 1,
      notes: '',
      customCategory: newItemCategory
    };
    
    setShoppingList(prev => [...prev, newItemObj]);
    setNewItem('');
    setNewItemQuantity('');
    
    setSnackbar({
      open: true,
      message: 'Ingrédient ajouté à la liste',
      severity: 'success'
    });
  };

  const clearCheckedItems = () => {
    setShoppingList(prev => prev.filter(item => !item.checked));
  };

  const clearAllItems = () => {
    setShoppingList([]);
    setSnackbar({
      open: true,
      message: 'Liste de courses vidée',
      severity: 'info'
    });
  };

  const exportShoppingList = () => {
    const listText = shoppingList.map(item => 
      `${item.checked ? '[✓]' : '[ ]'} ${item.quantity}x ${item.name}${item.notes ? ` (${item.notes})` : ''}`
    ).join('\n');
    
    const blob = new Blob([listText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `liste-courses-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    setSnackbar({
      open: true,
      message: 'Liste de courses téléchargée',
      severity: 'success'
    });
  };

  const printShoppingList = () => {
    const printContent = `
      <html>
        <head>
          <title>Liste de courses</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { color: #333; }
            .item { margin: 10px 0; padding: 5px; border-bottom: 1px solid #eee; }
            .checked { text-decoration: line-through; color: #888; }
            .category { font-weight: bold; color: #666; margin-top: 20px; }
            .quantity { color: #2196f3; }
          </style>
        </head>
        <body>
          <h1>📝 Liste de courses</h1>
          <p>Générée le ${new Date().toLocaleDateString('fr-FR')}</p>
          <p>${shoppingList.filter(i => !i.checked).length} articles à acheter</p>
          ${groupedByCategory ? 
            Object.entries(
              shoppingList.reduce((acc, item) => {
                const category = item.customCategory;
                if (!acc[category]) acc[category] = [];
                acc[category].push(item);
                return acc;
              }, {})
            ).map(([category, items]) => `
              <div class="category">${category}</div>
              ${items.map(item => `
                <div class="item ${item.checked ? 'checked' : ''}">
                  <span class="quantity">${item.quantity}x</span> ${item.name}
                  ${item.notes ? `<br><small>Note: ${item.notes}</small>` : ''}
                </div>
              `).join('')}
            `).join('')
            :
            shoppingList.map(item => `
              <div class="item ${item.checked ? 'checked' : ''}">
                <span class="quantity">${item.quantity}x</span> ${item.name}
                ${item.notes ? `<br><small>Note: ${item.notes}</small>` : ''}
              </div>
            `).join('')
          }
        </body>
      </html>
    `;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.print();
  };

  // Calculer les statistiques de la liste
  const shoppingListStats = {
    total: shoppingList.length,
    checked: shoppingList.filter(item => item.checked).length,
    remaining: shoppingList.filter(item => !item.checked).length,
    categories: new Set(shoppingList.map(item => item.customCategory)).size
  };

  const filteredAndSortedFavorites = () => {
    let filtered = [...favorites];
    
    if (filter !== 'all') {
      filtered = filtered.filter(recipe => recipe.category === filter);
    }
    
    switch (sortBy) {
      case 'name':
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'category':
        filtered.sort((a, b) => (a.category || '').localeCompare(b.category || ''));
        break;
      case 'area':
        filtered.sort((a, b) => (a.area || '').localeCompare(b.area || ''));
        break;
      case 'time':
        filtered.sort((a, b) => (b.timeSpent || 0) - (a.timeSpent || 0));
        break;
      case 'recent':
      default:
        break;
    }
    
    return filtered;
  };

  // Extraire les catégories uniques pour les filtres
  const categories = [...new Set(favorites.map(recipe => recipe.category).filter(Boolean))];

  if (!authAPI.isAuthenticated()) {
    return (
      <Container className="py-16">
        <Paper elevation={3} className="p-12 text-center">
          <Favorite sx={{ fontSize: 80, color: 'error.main', mb: 3 }} />
          <Typography variant="h4" gutterBottom>
            Connectez-vous pour voir vos favoris
          </Typography>
          <Typography variant="body1" color="textSecondary" paragraph>
            Vous devez être connecté pour accéder à vos recettes favorites
          </Typography>
          <Button
            variant="contained"
            onClick={() => navigate('/login')}
            className="btn-primary"
            size="large"
          >
            Se connecter
          </Button>
        </Paper>
      </Container>
    );
  }

  const sortedFavorites = filteredAndSortedFavorites();

  return (
    <Container maxWidth="lg" className="py-8">
      {/* En-tête */}
      <Paper elevation={2} className="p-6 mb-8 bg-gradient-to-r from-red-50 to-pink-50">
        <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={3}>
          <Box>
            <Typography variant="h3" gutterBottom className="text-gray-800 font-bold">
              <Favorite className="mr-3" sx={{ color: 'error.main' }} />
              Mes recettes favorites
            </Typography>
            <Typography variant="body1" color="textSecondary">
              {favorites.length} recette{favorites.length !== 1 ? 's' : ''} sauvegardée{favorites.length !== 1 ? 's' : ''}
              {stats.totalTimeSpent > 0 && ` • ${stats.totalTimeSpent} minutes totales`}
            </Typography>
          </Box>
          <Box display="flex" gap={2} flexWrap="wrap">
            <Button
              variant="outlined"
              startIcon={<SearchIcon />}
              onClick={navigateToSearch}  // Changé ici
            >
              Trouver plus de recettes
            </Button>
            <Button
              variant="outlined"
              startIcon={<Refresh />}
              onClick={handleRefresh}
              disabled={refreshing || loading}
            >
              {refreshing ? 'Rafraîchissement...' : 'Rafraîchir'}
            </Button>
            <Button
              variant="outlined"
              startIcon={<Share />}
              onClick={() => {
                if (navigator.share && favorites.length > 0) {
                  navigator.share({
                    title: 'Mes recettes favorites',
                    text: `J'ai ${favorites.length} recettes favorites sur Recipe Recommender!`,
                    url: window.location.href
                  });
                } else if (favorites.length > 0) {
                  navigator.clipboard.writeText(window.location.href);
                  setSnackbar({
                    open: true,
                    message: 'Lien copié dans le presse-papier !',
                    severity: 'info'
                  });
                }
              }}
              disabled={favorites.length === 0}
            >
              Partager
            </Button>
          </Box>
        </Box>
      </Paper>

      {/* Filtres et tris */}
      {favorites.length > 0 && (
        <Paper elevation={1} className="p-4 mb-6">
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <Box display="flex" alignItems="center" flexWrap="wrap" gap={2}>
                <Box display="flex" alignItems="center">
                  <FilterList sx={{ mr: 1, color: 'text.secondary' }} />
                  <Typography variant="subtitle2" sx={{ mr: 2 }}>
                    Filtrer:
                  </Typography>
                </Box>
                <Chip
                  label="Toutes"
                  onClick={() => setFilter('all')}
                  color={filter === 'all' ? "primary" : "default"}
                  variant={filter === 'all' ? "filled" : "outlined"}
                  size="small"
                />
                {categories.map((cat) => (
                  <Chip
                    key={cat}
                    label={cat}
                    onClick={() => setFilter(cat)}
                    color={filter === cat ? "primary" : "default"}
                    variant={filter === cat ? "filled" : "outlined"}
                    size="small"
                  />
                ))}
              </Box>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <Box display="flex" alignItems="center" justifyContent="flex-end" gap={2}>
                <Box display="flex" alignItems="center">
                  <Sort sx={{ mr: 1, color: 'text.secondary' }} />
                  <Typography variant="subtitle2" sx={{ mr: 2 }}>
                    Trier par:
                  </Typography>
                </Box>
                <FormControl size="small" sx={{ minWidth: 150 }}>
                  <InputLabel id="sort-by-label">Trier par</InputLabel>
                  <Select
                    labelId="sort-by-label"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    label="Trier par"
                  >
                    <MenuItem value="name">Nom (A-Z)</MenuItem>
                    <MenuItem value="category">Catégorie</MenuItem>
                    <MenuItem value="area">Cuisine</MenuItem>
                    <MenuItem value="time">Temps passé</MenuItem>
                    <MenuItem value="recent">Récentes</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            </Grid>
          </Grid>
        </Paper>
      )}

      {error && (
        <Alert severity="error" className="mb-6" onClose={() => {}}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box display="flex" flexDirection="column" alignItems="center" className="py-12">
          <CircularProgress size={60} />
          <Typography variant="body1" className="mt-4 text-gray-600">
            Chargement de vos recettes favorites...
          </Typography>
        </Box>
      ) : favorites.length === 0 ? (
        <Paper elevation={1} className="p-12 text-center">
          <Favorite sx={{ fontSize: 80, color: 'text.secondary', mb: 3 }} />
          <Typography variant="h5" gutterBottom>
            Aucune recette favorite
          </Typography>
          <Typography variant="body1" color="textSecondary" paragraph>
            Vous n'avez pas encore ajouté de recettes à vos favoris.
            Explorez nos recommandations et cliquez sur le cœur pour en ajouter!
          </Typography>
          <Box display="flex" gap={2} justifyContent="center" mt={3}>
            <Button
              variant="contained"
              onClick={() => navigate('/')}
              className="btn-primary"
            >
              Explorer les recommandations
            </Button>
            <Button
              variant="outlined"
              onClick={() => navigate('/search')}
            >
              Rechercher des recettes
            </Button>
          </Box>
        </Paper>
      ) : (
        <>
          {/* Statistiques */}
          <Grid container spacing={3} className="mb-8">
            <Grid item xs={12} sm={6} md={3}>
              <Paper elevation={1} className="p-4 text-center">
                <Box display="flex" alignItems="center" justifyContent="center" mb={1}>
                  <Category color="primary" />
                </Box>
                <Typography variant="h6" color="textSecondary">
                  Catégories
                </Typography>
                <Typography variant="h4" className="text-blue-600">
                  {stats.categories}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper elevation={1} className="p-4 text-center">
                <Box display="flex" alignItems="center" justifyContent="center" mb={1}>
                  <Public color="primary" />
                </Box>
                <Typography variant="h6" color="textSecondary">
                  Cuisines
                </Typography>
                <Typography variant="h4" className="text-green-600">
                  {stats.areas}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper elevation={1} className="p-4 text-center">
                <Box display="flex" alignItems="center" justifyContent="center" mb={1}>
                  <Timer color="primary" />
                </Box>
                <Typography variant="h6" color="textSecondary">
                  Temps total
                </Typography>
                <Typography variant="h4" className="text-purple-600">
                  {stats.totalTimeSpent}m
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Paper elevation={1} className="p-4 text-center">
                <Box display="flex" alignItems="center" justifyContent="center" mb={1}>
                  <AccessTime color="primary" />
                </Box>
                <Typography variant="h6" color="textSecondary">
                  Temps moyen
                </Typography>
                <Typography variant="h4" className="text-orange-600">
                  {stats.averageTime}m
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          {/* Liste des favoris */}
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <Typography variant="h5">
              {sortedFavorites.length} recette{sortedFavorites.length !== 1 ? 's' : ''} favorite{sortedFavorites.length !== 1 ? 's' : ''}
            </Typography>
            <Button
              variant="contained"
              color="primary"
              startIcon={<ShoppingCart />}
              onClick={generateShoppingList}
              disabled={favorites.length === 0}
            >
              Liste de courses avancée
              <Badge 
                badgeContent={favorites.length} 
                color="secondary" 
                sx={{ ml: 1 }}
              />
            </Button>
          </Box>
          
          <Grid container spacing={3}>
            {sortedFavorites.map((recipe, index) => (
              <Grid item xs={12} sm={6} md={4} key={recipe.id || index}>
                <Paper elevation={2} className="overflow-hidden h-full">
                  <RecipeCard 
                    recipe={recipe} 
                    initialLiked={true}
                    showSimilar={false}
                    onLikeUpdate={handleLikeUpdate}
                    showTimeSpent={true}
                  />
                  <Box p={2} className="bg-gray-50 border-t">
                    <Grid container spacing={1}>
                      <Grid item xs={6}>
                        {recipe.category && (
                          <Chip
                            icon={<Category fontSize="small" />}
                            label={recipe.category}
                            size="small"
                            variant="outlined"
                            className="w-full justify-start"
                          />
                        )}
                      </Grid>
                      <Grid item xs={6}>
                        {recipe.area && (
                          <Chip
                            icon={<Public fontSize="small" />}
                            label={recipe.area}
                            size="small"
                            variant="outlined"
                            className="w-full justify-start"
                          />
                        )}
                      </Grid>
                    </Grid>
                    {recipe.timeSpent > 0 && (
                      <Box mt={1} display="flex" alignItems="center">
                        <AccessTime fontSize="small" sx={{ mr: 0.5, color: 'text.secondary' }} />
                        <Typography variant="caption" color="textSecondary">
                          {Math.round(recipe.timeSpent / 60)} minutes consultées
                        </Typography>
                      </Box>
                    )}
                    <Box display="flex" justifyContent="space-between" mt={2}>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => navigate(`/recipe/${recipe.id}`)}
                      >
                        Voir détails
                      </Button>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => confirmDelete(recipe)}
                        title="Retirer des favoris"
                      >
                        <Delete />
                      </IconButton>
                    </Box>
                  </Box>
                </Paper>
              </Grid>
            ))}
          </Grid>

          {/* Dialogue de confirmation de suppression */}
          <Dialog
            open={deleteDialog}
            onClose={() => setDeleteDialog(false)}
          >
            <DialogTitle>Retirer des favoris</DialogTitle>
            <DialogContent>
              <Typography>
                Êtes-vous sûr de vouloir retirer "{recipeToDelete?.name}" de vos favoris ?
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                Cette recette restera disponible dans les recommandations.
              </Typography>
              {recipeToDelete?.timeSpent > 0 && (
                <Typography variant="caption" color="textSecondary" sx={{ mt: 1, display: 'block' }}>
                  Vous avez passé {Math.round(recipeToDelete.timeSpent / 60)} minutes sur cette recette.
                </Typography>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDeleteDialog(false)}>
                Annuler
              </Button>
              <Button
                onClick={() => handleRemoveFavorite(recipeToDelete?.id)}
                color="error"
                variant="contained"
              >
                Retirer
              </Button>
            </DialogActions>
          </Dialog>
        </>
      )}

      {/* Dialogue de liste de courses sophistiquée */}
      <Dialog
        open={shoppingListOpen}
        onClose={() => setShoppingListOpen(false)}
        maxWidth="md"
        fullWidth
        scroll="paper"
      >
        <DialogTitle>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="h5" className="flex items-center">
              <ShoppingCart sx={{ mr: 2, color: 'primary.main' }} />
              📝 Liste de courses avancée
            </Typography>
            <Box display="flex" gap={1}>
              <Tooltip title="Statistiques">
                <Chip 
                  label={`${shoppingListStats.remaining}/${shoppingListStats.total}`}
                  color={shoppingListStats.remaining === 0 ? "success" : "primary"}
                  variant="outlined"
                />
              </Tooltip>
              <IconButton onClick={() => setShoppingListOpen(false)} size="small">
                <Cancel />
              </IconButton>
            </Box>
          </Box>
        </DialogTitle>
        
        <DialogContent dividers>
          {/* Statistiques et contrôles */}
          <Box mb={3} p={2} bgcolor="#f5f5f5" borderRadius={2}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={6}>
                <Typography variant="subtitle1">
                  <strong>{shoppingListStats.total}</strong> ingrédients • 
                  <strong className="text-green-600"> {shoppingListStats.checked}</strong> achetés • 
                  <strong className="text-blue-600"> {shoppingListStats.remaining}</strong> restants
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Box display="flex" gap={1} justifyContent="flex-end">
                  <Button
                    size="small"
                    startIcon={<ClearAll />}
                    onClick={clearCheckedItems}
                    disabled={shoppingListStats.checked === 0}
                  >
                    Nettoyer
                  </Button>
                  <Button
                    size="small"
                    startIcon={groupedByCategory ? <ExpandLess /> : <ExpandMore />}
                    onClick={() => setGroupedByCategory(!groupedByCategory)}
                  >
                    {groupedByCategory ? 'Par catégorie' : 'Simple'}
                  </Button>
                  <Button
                    size="small"
                    startIcon={<Print />}
                    onClick={printShoppingList}
                    disabled={shoppingList.length === 0}
                  >
                    Imprimer
                  </Button>
                  <Button
                    size="small"
                    startIcon={<Download />}
                    onClick={exportShoppingList}
                    disabled={shoppingList.length === 0}
                  >
                    Exporter
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </Box>

          {/* Ajouter un ingrédient manuellement */}
          <Paper elevation={0} className="p-3 mb-3 border border-dashed">
            <Typography variant="subtitle2" gutterBottom>
              <Add fontSize="small" sx={{ mr: 1 }} />
              Ajouter un ingrédient manuellement
            </Typography>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  size="small"
                  label="Nom de l'ingrédient"
                  value={newItem}
                  onChange={(e) => setNewItem(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addCustomItem()}
                />
              </Grid>
              <Grid item xs={6} sm={2}>
                <TextField
                  fullWidth
                  size="small"
                  label="Quantité"
                  type="number"
                  value={newItemQuantity}
                  onChange={(e) => setNewItemQuantity(e.target.value)}
                />
              </Grid>
              <Grid item xs={6} sm={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Catégorie</InputLabel>
                  <Select
                    value={newItemCategory}
                    onChange={(e) => setNewItemCategory(e.target.value)}
                    label="Catégorie"
                  >
                    <MenuItem value="Légumes">Légumes</MenuItem>
                    <MenuItem value="Fruits">Fruits</MenuItem>
                    <MenuItem value="Viandes">Viandes</MenuItem>
                    <MenuItem value="Poissons">Poissons</MenuItem>
                    <MenuItem value="Produits laitiers">Produits laitiers</MenuItem>
                    <MenuItem value="Épicerie">Épicerie</MenuItem>
                    <MenuItem value="Épices">Épices</MenuItem>
                    <MenuItem value="Divers">Divers</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={3}>
                <Button
                  fullWidth
                  variant="contained"
                  onClick={addCustomItem}
                  disabled={!newItem.trim()}
                  startIcon={<Add />}
                >
                  Ajouter
                </Button>
              </Grid>
            </Grid>
          </Paper>

          {/* Liste des ingrédients */}
          {shoppingList.length === 0 ? (
            <Box textAlign="center" py={4}>
              <ShoppingCart sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h6" color="textSecondary">
                La liste de courses est vide
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Ajoutez des ingrédients manuellement ou générez une liste à partir de vos favoris
              </Typography>
            </Box>
          ) : (
            <>
              {/* Filtre pour afficher/masquer les éléments cochés */}
              <Box mb={2}>
                <FormControl component="fieldset">
                  <Box display="flex" alignItems="center">
                    <Checkbox
                      checked={showChecked}
                      onChange={(e) => setShowChecked(e.target.checked)}
                      size="small"
                    />
                    <Typography variant="body2">
                      Afficher les articles déjà achetés
                    </Typography>
                  </Box>
                </FormControl>
              </Box>

              {/* Liste groupée par catégorie */}
              {groupedByCategory ? (
                Object.entries(
                  shoppingList.reduce((acc, item) => {
                    const category = item.customCategory;
                    if (!acc[category]) acc[category] = [];
                    acc[category].push(item);
                    return acc;
                  }, {})
                ).map(([category, items]) => {
                  const categoryItems = showChecked ? items : items.filter(item => !item.checked);
                  if (categoryItems.length === 0) return null;
                  
                  return (
                    <Box key={category} mb={3}>
                      <Typography variant="h6" gutterBottom className="flex items-center">
                        <Chip 
                          label={category} 
                          size="small" 
                          sx={{ mr: 2, fontWeight: 'bold' }}
                        />
                        <Typography variant="caption" color="textSecondary">
                          ({categoryItems.length} articles)
                        </Typography>
                      </Typography>
                      <List dense>
                        {categoryItems.map((item) => (
                          <ListItem
                            key={item.id}
                            divider
                            className={item.checked ? 'opacity-50' : ''}
                          >
                            <ListItemIcon>
                              <Checkbox
                                edge="start"
                                checked={item.checked}
                                onChange={() => toggleItemChecked(item.id)}
                                tabIndex={-1}
                                disableRipple
                              />
                            </ListItemIcon>
                            <ListItemText
                              primary={
                                <Box display="flex" alignItems="center">
                                  {editedItems[item.id]?.name !== undefined ? (
                                    <TextField
                                      size="small"
                                      value={editedItems[item.id].name}
                                      onChange={(e) => startEditItem(item.id, 'name', e.target.value)}
                                      onBlur={() => saveEditItem(item.id, 'name')}
                                      onKeyPress={(e) => e.key === 'Enter' && saveEditItem(item.id, 'name')}
                                      autoFocus
                                    />
                                  ) : (
                                    <Typography 
                                      variant="body1" 
                                      className={item.checked ? 'line-through' : ''}
                                      onClick={() => startEditItem(item.id, 'name', item.name)}
                                    >
                                      <strong className="text-blue-600 mr-2">{item.quantity}x</strong>
                                      {item.name}
                                    </Typography>
                                  )}
                                </Box>
                              }
                              secondary={
                                <Box>
                                  <Typography variant="caption" color="textSecondary">
                                    Recettes: {item.recipes.slice(0, 2).join(', ')}
                                    {item.recipes.length > 2 && ` et ${item.recipes.length - 2} autres`}
                                  </Typography>
                                  {editedItems[item.id]?.notes !== undefined ? (
                                    <TextField
                                      size="small"
                                      fullWidth
                                      placeholder="Ajouter une note"
                                      value={editedItems[item.id].notes}
                                      onChange={(e) => startEditItem(item.id, 'notes', e.target.value)}
                                      onBlur={() => saveEditItem(item.id, 'notes')}
                                      sx={{ mt: 1 }}
                                    />
                                  ) : (
                                    item.notes && (
                                      <Typography variant="caption" color="textSecondary" display="block">
                                        📝 {item.notes}
                                      </Typography>
                                    )
                                  )}
                                </Box>
                              }
                            />
                            <ListItemSecondaryAction>
                              <Box display="flex" alignItems="center">
                                <Tooltip title="Diminuer quantité">
                                  <IconButton
                                    size="small"
                                    onClick={() => updateItemQuantity(item.id, -1)}
                                    disabled={item.quantity <= 1}
                                  >
                                    <Remove fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                                <Typography variant="body2" mx={1}>
                                  {item.quantity}
                                </Typography>
                                <Tooltip title="Augmenter quantité">
                                  <IconButton
                                    size="small"
                                    onClick={() => updateItemQuantity(item.id, 1)}
                                  >
                                    <Add fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Modifier">
                                  <IconButton
                                    size="small"
                                    onClick={() => startEditItem(item.id, 'notes', item.notes || '')}
                                  >
                                    <Edit fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Supprimer">
                                  <IconButton
                                    size="small"
                                    color="error"
                                    onClick={() => removeItem(item.id)}
                                  >
                                    <Delete fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              </Box>
                            </ListItemSecondaryAction>
                          </ListItem>
                        ))}
                      </List>
                    </Box>
                  );
                })
              ) : (
                /* Liste simple */
                <List dense>
                  {shoppingList
                    .filter(item => showChecked || !item.checked)
                    .map((item) => (
                      <ListItem key={item.id} divider className={item.checked ? 'opacity-50' : ''}>
                        <ListItemIcon>
                          <Checkbox
                            edge="start"
                            checked={item.checked}
                            onChange={() => toggleItemChecked(item.id)}
                            tabIndex={-1}
                            disableRipple
                          />
                        </ListItemIcon>
                        <ListItemText
                          primary={
                            <Box display="flex" alignItems="center">
                              <Chip 
                                label={item.customCategory} 
                                size="small" 
                                variant="outlined"
                                sx={{ mr: 2 }}
                              />
                              {editedItems[item.id]?.name !== undefined ? (
                                <TextField
                                  size="small"
                                  value={editedItems[item.id].name}
                                  onChange={(e) => startEditItem(item.id, 'name', e.target.value)}
                                  onBlur={() => saveEditItem(item.id, 'name')}
                                  onKeyPress={(e) => e.key === 'Enter' && saveEditItem(item.id, 'name')}
                                  autoFocus
                                />
                              ) : (
                                <Typography 
                                  variant="body1" 
                                  className={item.checked ? 'line-through' : ''}
                                  onClick={() => startEditItem(item.id, 'name', item.name)}
                                >
                                  <strong className="text-blue-600 mr-2">{item.quantity}x</strong>
                                  {item.name}
                                </Typography>
                              )}
                            </Box>
                          }
                          secondary={
                            <Box>
                              <Typography variant="caption" color="textSecondary">
                                Recettes: {item.recipes.slice(0, 2).join(', ')}
                                {item.recipes.length > 2 && ` et ${item.recipes.length - 2} autres`}
                              </Typography>
                              {editedItems[item.id]?.notes !== undefined ? (
                                <TextField
                                  size="small"
                                  fullWidth
                                  placeholder="Ajouter une note"
                                  value={editedItems[item.id].notes}
                                  onChange={(e) => startEditItem(item.id, 'notes', e.target.value)}
                                  onBlur={() => saveEditItem(item.id, 'notes')}
                                  sx={{ mt: 1 }}
                                />
                              ) : (
                                item.notes && (
                                  <Typography variant="caption" color="textSecondary" display="block">
                                    📝 {item.notes}
                                  </Typography>
                                )
                              )}
                            </Box>
                          }
                        />
                        <ListItemSecondaryAction>
                          <Box display="flex" alignItems="center">
                            <Tooltip title="Diminuer quantité">
                              <IconButton
                                size="small"
                                onClick={() => updateItemQuantity(item.id, -1)}
                                disabled={item.quantity <= 1}
                              >
                                <Remove fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Typography variant="body2" mx={1}>
                              {item.quantity}
                            </Typography>
                            <Tooltip title="Augmenter quantité">
                              <IconButton
                                size="small"
                                onClick={() => updateItemQuantity(item.id, 1)}
                              >
                                <Add fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Modifier">
                              <IconButton
                                size="small"
                                onClick={() => startEditItem(item.id, 'notes', item.notes || '')}
                              >
                                <Edit fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Supprimer">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => removeItem(item.id)}
                              >
                                <Delete fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Box>
                        </ListItemSecondaryAction>
                      </ListItem>
                    ))}
                </List>
              )}
            </>
          )}
        </DialogContent>
        
        <DialogActions>
          <Button
            onClick={() => {
              setShoppingList([]);
              setShoppingListOpen(false);
            }}
            color="error"
            startIcon={<ClearAll />}
          >
            Tout effacer
          </Button>
          <Button
            onClick={() => setShoppingListOpen(false)}
            startIcon={<CheckCircle />}
          >
            Enregistrer et fermer
          </Button>
        </DialogActions>
      </Dialog>

      {/* Conseils */}
      <Alert severity="info" className="mt-8">
        <Typography variant="body2">
          <strong>Astuce :</strong> Le temps passé sur vos recettes favorites est utilisé pour 
          améliorer vos recommandations futures. Plus vous interagissez, plus les recommandations sont précises.
        </Typography>
      </Alert>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setSnackbar({ ...snackbar, open: false })} 
          severity={snackbar.severity} 
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default Favorites;