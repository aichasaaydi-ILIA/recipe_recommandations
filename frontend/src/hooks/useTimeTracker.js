// src/hooks/useTimeTracker.js
import { useEffect, useRef } from 'react';
import { recipeAPI, authAPI } from '../services/api';

export const useTimeTracker = (pageId, minTimeToRecord = 10) => {
  const timerRef = useRef(null);
  const startTimeRef = useRef(null);
  const hasRecordedRef = useRef(false);
  
  const startTracking = () => {
    startTimeRef.current = Date.now();
    hasRecordedRef.current = false;
    
    // Démarrer le timer pour l'affichage en temps réel (optionnel)
    timerRef.current = setInterval(() => {
      // Logique de mise à jour du temps d'affichage si nécessaire
    }, 1000);
  };
  
  const stopTracking = async () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    // Calculer et enregistrer le temps passé
    if (startTimeRef.current && !hasRecordedRef.current) {
      const endTime = Date.now();
      const timeSpent = Math.floor((endTime - startTimeRef.current) / 1000);
      
      // Enregistrer seulement si l'utilisateur est connecté et a passé suffisamment de temps
      if (authAPI.isAuthenticated() && timeSpent >= minTimeToRecord && pageId) {
        hasRecordedRef.current = true;
        
        try {
          await recipeAPI.recordView(pageId, timeSpent);
          console.log(`[TimeTracker] Temps enregistré: ${timeSpent}s pour ${pageId}`);
          return timeSpent;
        } catch (error) {
          console.error('[TimeTracker] Erreur:', error);
        }
      }
    }
    
    return 0;
  };
  
  const getElapsedTime = () => {
    if (startTimeRef.current) {
      return Math.floor((Date.now() - startTimeRef.current) / 1000);
    }
    return 0;
  };
  
  // Nettoyer à la fin
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);
  
  return {
    startTracking,
    stopTracking,
    getElapsedTime
  };
};