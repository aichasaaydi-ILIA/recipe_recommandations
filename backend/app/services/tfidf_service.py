# backend/app/services/tfidf_service.py
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from pymongo import MongoClient
from typing import List, Dict, Any, Tuple
import pickle
import os
from datetime import datetime
from bson import ObjectId

class MongoDBTFIDFService:
    #initialisation lors de l'instanciaition
    def __init__(self, mongo_uri: str = None):
        if mongo_uri is None:
            mongo_uri = "mongodb+srv://aichasaaydi156_db_user:PYUiGCYZRmHLw9gq@recipycluster.xfanipy.mongodb.net/?retryWrites=true&w=majority"
        #un db user a le droit pour un cluster et chaque cluster contint plusieurs DB
        self.client = MongoClient(mongo_uri)
        self.db = self.client.REcettesDB
        self.recipes_collection = self.db.recipes
        
        # Charger ou créer le modèle TF-IDF
        self.vectorizer = None
        self.tfidf_matrix = None
        self.recipe_ids = []
        self._load_or_build_model()
    def _prepare_text_for_recipe(self, recipe: Dict[str, Any]) -> str:
        """Prépare le texte combiné pour une recette"""
        text_parts = []
        
        # Catégorie
        if recipe.get('category'):
            text_parts.append(str(recipe['category']).lower())
        
        # Cuisine (area)
        if recipe.get('area'):
            text_parts.append(str(recipe['area']).lower())
        
        # Tags
        tags = recipe.get('tags', [])
        if tags and isinstance(tags, list):
            for tag in tags:
                if tag:
                    text_parts.append(str(tag).lower())
        
        # Ingrédients
        ingredients = recipe.get('ingredients', [])
        if ingredients and isinstance(ingredients, list):
            for ingredient in ingredients:
                if ingredient:
                    # Nettoyer l'ingrédient (enlever les mesures)
                    ingredient_text = str(ingredient).lower()
                    # Enlever les chiffres et unités de mesure
                    ingredient_text = ' '.join([word for word in ingredient_text.split() 
                                              if not word.isdigit()])
                    text_parts.append(ingredient_text)
        
        # Nom de la recette
        if recipe.get('name'):
            name_words = str(recipe['name']).lower().split()
            text_parts.extend(name_words)
        
        return ' '.join(text_parts)
    
    def _load_or_build_model(self):
        """Charge le modèle s'il existe, sinon le construit"""
        model_path = 'tfidf_model.pkl'
        
        try:
            if os.path.exists(model_path):
                print("📁 Chargement du modèle TF-IDF existant...")
                self._load_model(model_path)
                print(f"✅ Modèle chargé: {len(self.recipe_ids)} recettes")
            else:
                print("🔨 Construction du modèle TF-IDF...")
                self._build_model()
                self._save_model(model_path)
        except Exception as e:
            print(f"❌ Erreur lors du chargement/construction: {e}")
            print("🔨 Reconstruction du modèle...")
            self._build_model()
            self._save_model(model_path)
    
    def _build_model(self):
        """Construit le modèle TF-IDF à partir de MongoDB"""
        try:
            # Récupérer toutes les recettes
            recipes = list(self.recipes_collection.find({}))
            #chaque recipe est une dictionnaire
            if not recipes:
                print("⚠️ Aucune recette trouvée dans la base de données")
                return
            
            # Préparer les IDs et textes
            self.recipe_ids = []
            texts = []
            
            for recipe in recipes:
                recipe_id = str(recipe.get('id') or str(recipe.get('_id', '')))
                if recipe_id:
                    self.recipe_ids.append(recipe_id)
                    text = self._prepare_text_for_recipe(recipe)
                    texts.append(text)
            
            if not texts:
                print("⚠️ Aucun texte valide pour construire le modèle")
                return
            
            # Créer le vectorizer TF-IDF
            self.vectorizer = TfidfVectorizer(
                stop_words='english',
                max_features=500,
                min_df=1,
                max_df=0.85
            )
            
            # Entraîner le modèle
            self.tfidf_matrix = self.vectorizer.fit_transform(texts)
            
            print(f"✅ Modèle TF-IDF construit: {len(self.recipe_ids)} recettes, {self.tfidf_matrix.shape[1]} features")
            print(f"   Vocabulaire: {len(self.vectorizer.get_feature_names_out())} mots")
            
        except Exception as e:
            print(f"❌ Erreur lors de la construction du modèle: {e}")
            raise
    
   
    def get_recipe_vector(self, recipe_id: str) -> np.ndarray:
        """Récupère le vecteur TF-IDF d'une recette spécifique"""
        try:
            # Chercher l'index de la recette dans le modèle existant
            if recipe_id in self.recipe_ids:
                idx = self.recipe_ids.index(recipe_id)
                return self.tfidf_matrix[idx].toarray().flatten()
            
            # Si la recette n'est pas dans le modèle, la chercher dans la base
            recipe = self.recipes_collection.find_one({"id": recipe_id})
            if not recipe:
                print(f"⚠️ Recette {recipe_id} non trouvée dans la base")
                return None
            
            # Créer le vecteur pour cette recette seule
            text = self._prepare_text_for_recipe(recipe)
            vector = self.vectorizer.transform([text])
            
            # Ajouter cette recette au modèle
            self.recipe_ids.append(recipe_id)
            
            # Mettre à jour la matrice TF-IDF
            if hasattr(self.tfidf_matrix, 'toarray'):
                # Convertir la matrice sparse existante en CSR pour la concaténation
                from scipy.sparse import vstack, csr_matrix
                
                # S'assurer que les deux matrices sont en format CSR
                existing_matrix = csr_matrix(self.tfidf_matrix)
                new_vector = csr_matrix(vector)
                
                # Concaténer verticalement
                self.tfidf_matrix = vstack([existing_matrix, new_vector])
            else:
                # Si tfidf_matrix n'est pas encore défini (première recette)
                self.tfidf_matrix = vector
            self._save_model()
            print(f"✅ Recette {recipe_id} ajoutée au modèle et vecteur généré")
            return vector.toarray().flatten()

        except Exception as e:
            print(f"❌ Erreur lors de la récupération du vecteur pour {recipe_id}: {e}")
            return None

    
    # def calculate_user_profile(self, liked_recipe_ids: List[str], 
    #                           time_spent: Dict[str, int] = None) -> np.ndarray:
    #     """Calcule le profil vectoriel de l'utilisateur"""
    #     if not liked_recipe_ids:
    #         print("⚠️ Aucune recette aimée pour calculer le profil")
    #         return None
        
    #     vectors = []
    #     weights = []
        
    #     print(f"📊 Calcul du profil utilisateur avec {len(liked_recipe_ids)} recettes aimées")
        
    #     for recipe_id in liked_recipe_ids:
    #         vector = self.get_recipe_vector(recipe_id)
    #         if vector is not None:
    #             vectors.append(vector)
                
    #             # Ponderer par le temps passé si disponible
    #             weight = 1.0
    #             if time_spent and recipe_id in time_spent:
    #                 # Normaliser le temps passé (max 1 heure = poids 3.0)
    #                 time_weight = min(time_spent[recipe_id] / 1200, 3.0)  # 1200 secondes = 20 minutes
    #                 weight += time_weight
    #                 print(f"   Recette {recipe_id}: poids {weight:.2f} (temps: {time_spent[recipe_id]}s)")
                
    #             weights.append(weight)
    #         else:
    #             print(f"⚠️ Vecteur non trouvé pour la recette {recipe_id}")
        
    #     if not vectors:
    #         print("⚠️ Aucun vecteur valide pour calculer le profil")
    #         return None
        
    #     # Moyenne pondérée des vecteurs
    #     vectors_array = np.array(vectors)
    #     weights_array = np.array(weights)
        
    #     if len(vectors) == 1:
    #         user_profile = vectors_array[0]
    #     else:
    #         # Calculer la moyenne pondérée
    #         user_profile = np.average(vectors_array, axis=0, weights=weights_array)
        
    #     # Normaliser le vecteur
    #     #on calcule la norme euclidienne de vecteur profil
    #     norm = np.linalg.norm(user_profile)
    #     if norm > 0:
    #         user_profile = user_profile / norm
        
    #     print(f"✅ Profil utilisateur calculé: vecteur de taille {len(user_profile)}")
    #     return user_profile
    


    def calculate_user_profile(self, liked_recipe_ids: List[str], 
                          consulted_recipe_ids: List[str] = None,  # NOUVEAU paramètre
                          time_spent: Dict[str, int] = None) -> np.ndarray:
        """Calcule le profil vectoriel de l'utilisateur"""
        # Combiner toutes les recettes pertinentes
        all_recipe_ids = list(set(liked_recipe_ids + (consulted_recipe_ids or [])))
        
        if not all_recipe_ids:
            print("⚠️ Aucune recette aimée ou consultée pour calculer le profil")
            return None
        
        vectors = []
        weights = []
        
        print(f"📊 Calcul du profil utilisateur:")
        print(f"   - {len(liked_recipe_ids)} recettes aimées")
        print(f"   - {len(consulted_recipe_ids or [])} recettes consultées")
        
        # Traiter les recettes aimées (poids plus élevé)
        liked_set = set(liked_recipe_ids)
        for recipe_id in all_recipe_ids:
            vector = self.get_recipe_vector(recipe_id)
            if vector is not None:
                vectors.append(vector)
                
                # Poids de base dépendant du type
                if recipe_id in liked_set:
                    # Recette aimée: poids de base élevé
                    weight = 3.0  # Poids fort pour les recettes aimées
                    print(f"   Recette {recipe_id}: AIMÉE → poids base = {weight}")
                else:
                    # Recette juste consultée: poids de base faible
                    weight = 1.0  # Poids faible pour les recettes consultées
                    print(f"   Recette {recipe_id}: CONSULTÉE → poids base = {weight}")
                
                # Augmenter le poids basé sur le temps passé
                if time_spent and recipe_id in time_spent:
                    # Normaliser le temps passé
                    time_seconds = time_spent[recipe_id]
                    time_weight = min(time_seconds / 600, 2.0)  # 600 secondes = 10 minutes, max +2.0
                    weight += time_weight
                    print(f"     + temps {time_seconds}s → poids supplémentaire +{time_weight:.2f}")
                
                weights.append(weight)
                print(f"     = poids final: {weight:.2f}")
            else:
                print(f"⚠️ Vecteur non trouvé pour la recette {recipe_id}")
        
        if not vectors:
            print("⚠️ Aucun vecteur valide pour calculer le profil")
            return None
        
        # Moyenne pondérée des vecteurs
        vectors_array = np.array(vectors)
        weights_array = np.array(weights)
        
        if len(vectors) == 1:
            user_profile = vectors_array[0]
        else:
            # Calculer la moyenne pondérée
            user_profile = np.average(vectors_array, axis=0, weights=weights_array)
        
        # Normaliser le vecteur
        norm = np.linalg.norm(user_profile)
        if norm > 0:
            user_profile = user_profile / norm
        
        print(f"✅ Profil utilisateur calculé: vecteur de taille {len(user_profile)}")
        return user_profile




    def get_similar_recipes(self, user_profile: np.ndarray, 
                           exclude_recipe_ids: List[str] = None,
                           limit: int = 40) -> List[Tuple[str, float]]:
        """Trouve les recettes similaires au profil utilisateur"""
        if user_profile is None:
            print("⚠️ Profil utilisateur vide, pas de recommandations")
            return []
        
        print(f"🔍 Recherche de recettes similaires (exclure: {len(exclude_recipe_ids or [])} recettes)")
        
        # Calculer la similarité cosinus avec toutes les recettes
        #[0] extrait cette ligne pour obtenir un tableau simple 1D car ca retourne 
        similarities = cosine_similarity([user_profile], self.tfidf_matrix)[0]
        
        # Créer la liste des résultats
        results = []
        exclude_set = set(exclude_recipe_ids or [])
        
        for idx, similarity in enumerate(similarities):
            recipe_id = self.recipe_ids[idx]
            
            # Exclure les recettes déjà aimées/vues
            if recipe_id in exclude_set:
                continue
            
            results.append((recipe_id, similarity))
        
        # Trier par similarité décroissante
        results.sort(key=lambda x: x[1], reverse=True)
        
        print(f"✅ {len(results)} recettes similaires trouvées")
        if results:
            print(f"   Meilleure similarité: {results[0][1]:.3f}")
        
        return results[:limit]
    #limite des recettes afficher sont 40 par deffaut si il ne sont pas indiquer
    def update_user_profile_in_db(self, user_id: str, user_profile: np.ndarray):
        """Met à jour le profil vectoriel dans MongoDB"""
        if user_profile is None:
            print("⚠️ Profil utilisateur vide, non sauvegardé")
            return
        
        try:
            # Convertir le vecteur numpy en liste pour MongoDB
            profile_list = user_profile.tolist()
            
            # DEBUG: Afficher le type de user_id
            print(f"🔄 Tentative de mise à jour du profil pour user_id: {user_id} (type: {type(user_id)})")
            
            # Essayer d'abord avec ObjectId si c'est un ObjectId valide
            #ObjectId(user_id) convertit cette chaîne en objet ObjectId utilisable pour faire des requêtes dans MongoDB.
            try:
                user_obj_id = ObjectId(user_id)
                user_filter = {"_id": user_obj_id}
            except:
                # Si ce n'est pas un ObjectId valide, chercher par email
                print(f"ℹ️ user_id n'est pas un ObjectId valide, recherche par email...")
                user_filter = {"email": user_id}
            
            # Vérifier si l'utilisateur existe
            user = self.db.users.find_one(user_filter)
            if not user:
                print(f"⚠️ Utilisateur non trouvé avec le filtre: {user_filter}")
                return
            
            print(f"✅ Utilisateur trouvé: {user.get('username')} ({user.get('email')})")
            
            # Mettre à jour le profil
            result = self.db.users.update_one(
                user_filter,
                {
                    "$set": {
                        "preferences.profile_vector": profile_list,
                        "preferences.vector_last_updated": datetime.utcnow()
                    }
                }
            )
            
            if result.modified_count > 0:
                print(f"✅ Profil vectoriel mis à jour avec succès pour l'utilisateur")
                print(f"   Taille du vecteur: {len(profile_list)}")
            else:
                print(f"⚠️ Aucune modification pour l'utilisateur")
                
        except Exception as e:
            print(f"❌ Erreur lors de la mise à jour du profil dans MongoDB: {e}")
            import traceback
            traceback.print_exc()
    
    def _save_model(self, path: str):
        """Sauvegarde le modèle TF-IDF"""
        try:
            with open(path, 'wb') as f:
                pickle.dump({
                    'vectorizer': self.vectorizer,
                    'tfidf_matrix': self.tfidf_matrix,
                    'recipe_ids': self.recipe_ids
                }, f)
            print(f"💾 Modèle sauvegardé dans {path}")
        except Exception as e:
            print(f"❌ Erreur lors de la sauvegarde du modèle: {e}")
    
    def _load_model(self, path: str):
        """Charge un modèle TF-IDF"""
        try:
            with open(path, 'rb') as f:
                data = pickle.load(f)
                self.vectorizer = data['vectorizer']
                self.tfidf_matrix = data['tfidf_matrix']
                self.recipe_ids = data['recipe_ids']
            print(f"📁 Modèle chargé depuis {path}")
        except Exception as e:
            print(f"❌ Erreur lors du chargement du modèle: {e}")
            raise

# Instance globale
tfidf_service = MongoDBTFIDFService()