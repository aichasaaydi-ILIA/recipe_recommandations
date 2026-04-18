// src/components/RecipeCard.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Favorite, 
  FavoriteBorder, 
  AccessTime, 
  Info,
  Timer,
  RestaurantMenu 
} from '@mui/icons-material';
import { recipeAPI, userAPI } from '../services/api';

const RecipeCard = ({ recipe, showSimilar = false, onLike, onLikeUpdate, initialLiked = false, showTimeSpent = false }) => {
  const navigate = useNavigate();
  const [isLiked, setIsLiked] = useState(initialLiked);
  const [similarRecipes, setSimilarRecipes] = useState([]);
  const [showDetails, setShowDetails] = useState(false);
  const [loadingSimilar, setLoadingSimilar] = useState(false);
  const [timeSpent, setTimeSpent] = useState(0);
  const [userProfile, setUserProfile] = useState(null);
  const [imageError, setImageError] = useState(false);

  // Fonction pour vérifier si une URL est valide
  const isValidImageUrl = (url) => {
    if (!url) return false;
    const urlStr = String(url).trim();
    return urlStr !== '' && 
           urlStr !== 'nan' && 
           urlStr.toLowerCase() !== 'null' && 
           urlStr.toLowerCase() !== 'undefined' &&
           (urlStr.startsWith('http://') || urlStr.startsWith('https://'));
  };

  // Charger l'état initial des likes et du temps passé
  useEffect(() => {
    const loadUserData = async () => {
      try {
        const profile = await userAPI.getProfile();
        setUserProfile(profile);
        
        // Vérifier si la recette est déjà likée
        const likedRecipes = profile.preferences?.liked_recipes || [];
        setIsLiked(likedRecipes.includes(recipe.id?.toString()));
        
        // Récupérer le temps passé si disponible
        const timeData = profile.preferences?.time_spent || {};
        if (recipe.id && timeData[recipe.id]) {
          setTimeSpent(timeData[recipe.id]);
        }
      } catch (error) {
        console.warn('Erreur lors du chargement des données utilisateur:', error);
      }
    };
    
    if (recipe.id) {
      loadUserData();
    }
  }, [recipe.id]);

  const handleLike = async (e) => {
    e.stopPropagation();
    try {
      const newLikedState = !isLiked;
      
      // Appeler l'API avec l'action appropriée
      await recipeAPI.likeRecipe(recipe.id, newLikedState ? 'like' : 'unlike');
      
      setIsLiked(newLikedState);
      
      // Mettre à jour le profil local
      if (userProfile) {
        const updatedLikes = newLikedState 
          ? [...(userProfile.preferences?.liked_recipes || []), recipe.id]
          : (userProfile.preferences?.liked_recipes || []).filter(id => id !== recipe.id);
        
        setUserProfile({
          ...userProfile,
          preferences: {
            ...userProfile.preferences,
            liked_recipes: updatedLikes
          }
        });
      }
      
      // Notifier les composants parents
      if (onLike) {
        onLike(recipe.id);
      }
      
      if (onLikeUpdate) {
        onLikeUpdate(recipe.id, newLikedState);
      }
      
      // Afficher une notification
      if (newLikedState) {
        console.log(`✅ Recette "${recipe.name}" ajoutée aux favoris`);
      } else {
        console.log(`❌ Recette "${recipe.name}" retirée des favoris`);
      }
      
    } catch (error) {
      console.error('Error liking recipe:', error);
      // Revertir l'état en cas d'erreur
      setIsLiked(!isLiked);
    }
  };

  const handleShowDetails = async (e) => {
    e.stopPropagation();
    
    if (!showDetails && similarRecipes.length === 0) {
      setLoadingSimilar(true);
      try {
        const similar = await recipeAPI.getSimilarRecipes([recipe.id]);
        setSimilarRecipes(similar);
      } catch (error) {
        console.error('Error fetching similar recipes:', error);
      } finally {
        setLoadingSimilar(false);
      }
    }
    
    setShowDetails(!showDetails);
  };

  const handleNavigateToDetail = () => {
    navigate(`/recipe/${recipe.id}`);
  };

  const handleSimilarClick = (similarRecipeId) => {
    navigate(`/recipe/${similarRecipeId}`);
  };

  // Formater le temps passé
  const formatTimeSpent = (seconds) => {
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m${remainingSeconds > 0 ? ` ${remainingSeconds}s` : ''}`;
  };

  // Gérer l'erreur d'image
  const handleImageError = (e) => {
    console.log(`Image error for recipe ${recipe.id}: ${recipe.thumbnail}`);
    setImageError(true);
    e.target.src = 'https://via.placeholder.com/400x300?text=Recette';
  };

  // Vérifier si l'image est valide
  const isValidThumbnail = !imageError && isValidImageUrl(recipe.thumbnail);

  return (
    <div className="recipe-card bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300 h-full flex flex-col">
      {/* Image cliquable - CORRIGÉ */}
      <div 
        className="relative cursor-pointer flex-shrink-0"
        onClick={handleNavigateToDetail}
      >
        <div className="w-full h-48 bg-gray-100 relative">
          {isValidThumbnail ? (
            <img
              src={recipe.thumbnail}
              alt={recipe.name}
              className="w-full h-full object-cover"
              onError={handleImageError}
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-r from-gray-200 to-gray-300">
              <div className="text-center">
                <RestaurantMenu className="text-gray-400 text-4xl mb-2 mx-auto" />
                <span className="text-gray-500 text-sm">{recipe.name}</span>
              </div>
            </div>
          )}
        </div>
        
        <button
          onClick={handleLike}
          className="absolute top-3 right-3 bg-white p-2 rounded-full shadow-md hover:bg-gray-100 transition-colors z-10"
          title={isLiked ? "Retirer des favoris" : "Ajouter aux favoris"}
          aria-label={isLiked ? "Retirer des favoris" : "Ajouter aux favoris"}
        >
          {isLiked ? (
            <Favorite className="text-red-500" />
          ) : (
            <FavoriteBorder className="text-gray-600" />
          )}
        </button>
        
        {/* Badge de temps passé */}
        {showTimeSpent && timeSpent > 0 && (
          <div className="absolute top-3 left-3 bg-blue-600 text-white px-2 py-1 rounded-full text-xs font-medium flex items-center">
            <Timer fontSize="small" className="mr-1" />
            {formatTimeSpent(timeSpent)}
          </div>
        )}
      </div>
      
      <div className="p-4 flex-grow flex flex-col">
        {/* Titre cliquable */}
        <div className="mb-2 flex-grow">
          <h3 
            className="text-xl font-bold text-gray-800 hover:text-blue-600 cursor-pointer transition-colors line-clamp-1"
            onClick={handleNavigateToDetail}
            title={recipe.name}
          >
            {recipe.name}
          </h3>
        </div>
        
        {/* Catégories et tags */}
        <div className="flex flex-wrap gap-2 mb-3">
          {recipe.category && (
            <span 
              className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
              title={`Catégorie: ${recipe.category}`}
            >
              {recipe.category}
            </span>
          )}
          {recipe.area && (
            <span 
              className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full"
              title={`Cuisine: ${recipe.area}`}
            >
              {recipe.area}
            </span>
          )}
          {recipe.tags && recipe.tags.slice(0, 2).map((tag, index) => (
            <span
              key={index}
              className="px-2 py-1 bg-gray-100 text-gray-800 text-xs rounded-full"
              title={`Tag: ${tag}`}
            >
              {tag}
            </span>
          ))}
        </div>
        
        {/* Ingrédients principaux */}
        <div className="mb-3">
          <h4 className="font-semibold text-gray-700 mb-1 text-sm">Ingrédients principaux:</h4>
          <p className="text-sm text-gray-600 line-clamp-2" title={recipe.ingredients?.slice(0, 5).join(', ')}>
            {recipe.ingredients?.slice(0, 3).join(', ')}...
          </p>
        </div>
        
        {/* Footer avec temps et bouton Détails */}
        <div className="mt-auto pt-3 border-t">
          <div className="flex justify-between items-center">
            
            {showSimilar && (
              <button
                onClick={handleShowDetails}
                className="flex items-center text-blue-600 hover:text-blue-800 text-sm font-medium bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-md transition-colors duration-200"
                title={showDetails ? "Masquer les détails" : "Voir les détails"}
                disabled={loadingSimilar}
              >
                <Info fontSize="small" className="mr-1.5" />
                {loadingSimilar ? 'Chargement...' : (showDetails ? 'Masquer' : 'Détails')}
              </button>
            )}
          </div>
          
          {/* État du like */}
          {isLiked && (
            <div className="mt-2 flex items-center text-xs text-red-600">
              <Favorite fontSize="small" className="mr-1" />
              <span>Dans vos favoris</span>
            </div>
          )}
          
          {/* Section des détails (recettes similaires) */}
          {showDetails && similarRecipes.length > 0 && (
            <div className="mt-4 pt-3 border-t">
              <h4 className="font-semibold text-gray-700 mb-2 text-sm">Recettes similaires:</h4>
              <div className="space-y-2">
                {similarRecipes.slice(0, 3).map((similar, index) => (
                  <div 
                    key={index} 
                    className="flex items-center text-sm hover:bg-gray-50 p-2 rounded cursor-pointer transition-colors"
                    onClick={() => handleSimilarClick(similar.id)}
                    title={`Voir "${similar.name}"`}
                  >
                    <div className="w-2 h-2 bg-blue-500 rounded-full mr-2 flex-shrink-0"></div>
                    <span className="text-gray-700 truncate hover:text-blue-600">
                      {similar.name}
                    </span>
                  </div>
                ))}
              </div>
              
              {/* Lien vers la page détail */}
              <div className="mt-3 pt-3 border-t">
                <button
                  onClick={handleNavigateToDetail}
                  className="w-full text-center text-blue-600 hover:text-blue-800 text-sm font-medium py-1.5 hover:bg-blue-50 rounded transition-colors"
                >
                  Voir tous les détails de cette recette →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RecipeCard;