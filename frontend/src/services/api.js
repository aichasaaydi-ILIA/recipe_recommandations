// src/services/api.js
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour ajouter le token JWT
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const authAPI = {
  signup: async (userData) => {
    const response = await api.post('/users/signup', userData);
    if (response.data.access_token) {
      localStorage.setItem('access_token', response.data.access_token);
      localStorage.setItem('user_id', response.data.user_id);
      localStorage.setItem('first_login', response.data.first_login.toString());
    }
    return response.data;
  },

  login: async (credentials) => {
    const response = await api.post('/users/login', credentials);
    if (response.data.access_token) {
      localStorage.setItem('access_token', response.data.access_token);
      localStorage.setItem('user_id', response.data.user_id);
      localStorage.setItem('first_login', response.data.first_login.toString());
    }
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user_id');
    localStorage.removeItem('first_login');
  },

  getCurrentUser: () => {
    return {
      token: localStorage.getItem('access_token'),
      userId: localStorage.getItem('user_id'),
      firstLogin: localStorage.getItem('first_login') === 'true',
    };
  },

  isAuthenticated: () => {
    return !!localStorage.getItem('access_token');
  },
};

export const recipeAPI = {
  getRecommendations: async () => {
    const response = await api.get('/users/recommendations');
    return response.data;
  },

  getFavoriteRecipes: async () => {
    const response = await api.get('/users/favorites');
    return response.data;
  },

  getRecipeById: async (recipeId) => {
    const response = await api.get(`/recipes/${recipeId}`);
    return response.data;
  },

  getRecipe: async (recipeId) => {
    const response = await api.get(`/recipes/${recipeId}`);
    return response.data;
  },

  getSimilarRecipes: async (recipeIds) => {
    const response = await api.post('/recipes/similar', {
      recipe_ids: recipeIds,
      limit: 10,
    });
    return response.data;
  },

  searchRecipes: async (query) => {
    const response = await api.get('/recipes/search/', { params: query });
    return response.data;
  },

  likeRecipe: async (recipeId, action = "toggle") => {
    try {
      const response = await api.post(`/users/like-recipe/${recipeId}`, {
        action: action
      });
      return response.data;
    } catch (error) {
      console.error('Erreur lors du like:', error);
      throw error;
    }
  },

  recordView: async (recipeId, timeSpent) => {
    try {
      const response = await api.post(`/users/record-view/${recipeId}`, {
        time_spent: timeSpent
      });
      return response.data;
    } catch (error) {
      console.error('Erreur lors de l\'enregistrement du temps:', error);
      // Ne pas lancer l'erreur pour ne pas perturber l'expérience utilisateur
      return null;
    }
  },
};

export const userAPI = {
    getStats: async () => {
    try {
      const response = await api.get('/users/stats');
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la récupération des statistiques:', error);
      throw error;
    }
  },

   updatePreferences: async (preferences) => {
    try {
      const response = await api.post('/users/update-preferences', preferences);
      localStorage.setItem('first_login', 'false');
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la mise à jour des préférences:', error);
      throw error;
    }
  },

   // NOUVELLE FONCTION : Mettre à jour le profil
  updateProfile: async (profileData) => {
    const response = await api.put('/users/profile', profileData);
    return response.data;
  },

   deleteAccount: async () => {
    const response = await api.delete('/users/account');
    return response.data;
  },

    getFavoriteRecipes: async () => {
    try {
      const response = await api.get('/users/favorites');
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la récupération des favoris:', error);
      throw error;
    }
  },


  getProfile: async () => {
    const response = await api.get('/users/profile');
    return response.data;
  },
};

export default api;