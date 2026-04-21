-- French Padel Clubs Seed Data
-- Run this to populate venues table with comprehensive French padel clubs

INSERT INTO public.venues (name, address, city, location, provider_source)
VALUES
  -- PARIS & ILE-DE-FRANCE
  (
    'Padel Royal Club Versailles',
    'Avenue de Paris 123',
    'Versailles',
    ST_MakePoint(2.1306, 48.8047)::geography,
    'seed'
  ),
  (
    '4Padel Antony',
    'Rue de la Croix de Berny 45',
    'Antony',
    ST_MakePoint(2.2943, 48.7542)::geography,
    'seed'
  ),
  (
    'Paris Padel Arena',
    'Boulevard de la Villette 200',
    'Paris',
    ST_MakePoint(2.3822, 48.8791)::geography,
    'seed'
  ),
  (
    'Padel Paris Centre',
    'Rue de Rivoli 78',
    'Paris',
    ST_MakePoint(2.3502, 48.8614)::geography,
    'seed'
  ),
  (
    'Marais Padel Club',
    'Rue des Francs Bourgeois 120',
    'Paris',
    ST_MakePoint(2.3641, 48.8626)::geography,
    'seed'
  ),
  (
    'Padel La Défense',
    'Esplanade de La Défense 50',
    'La Défense',
    ST_MakePoint(2.2396, 48.8920)::geography,
    'seed'
  ),
  (
    'Boulogne Padel Club',
    'Avenue André Morizet 88',
    'Boulogne-Billancourt',
    ST_MakePoint(2.2376, 48.8350)::geography,
    'seed'
  ),
  (
    'Neuilly Padel Sports',
    'Rue du Château 45',
    'Neuilly-sur-Seine',
    ST_MakePoint(2.2766, 48.8811)::geography,
    'seed'
  ),
  (
    'Saint-Denis Padel Club',
    'Avenue Jean Lolive 89',
    'Saint-Denis',
    ST_MakePoint(2.3597, 48.9356)::geography,
    'seed'
  ),
  (
    'Montreuil Padel Courts',
    'Rue de la Mare 56',
    'Montreuil',
    ST_MakePoint(2.4412, 48.8621)::geography,
    'seed'
  ),
  (
    'Vincennes Padel Club',
    'Avenue de Paris 234',
    'Vincennes',
    ST_MakePoint(2.4382, 48.8453)::geography,
    'seed'
  ),
  (
    'Porte de Vanves Padel',
    'Rue Daguerre 12',
    'Paris',
    ST_MakePoint(2.3285, 48.8300)::geography,
    'seed'
  ),
  (
    'Créteil Padel Center',
    'Rue des Buttes 78',
    'Créteil',
    ST_MakePoint(2.4588, 48.7793)::geography,
    'seed'
  ),
  (
    'Noisy-le-Grand Padel',
    'Boulevard de la Marne 91',
    'Noisy-le-Grand',
    ST_MakePoint(2.5368, 48.8431)::geography,
    'seed'
  ),
  (
    'Torcy Padel Club',
    'Allée des Combattants 15',
    'Torcy',
    ST_MakePoint(2.6524, 48.8634)::geography,
    'seed'
  ),
  -- LYON
  (
    'Lyon Padel Club',
    'Avenue Berthelot 156',
    'Lyon',
    ST_MakePoint(4.8397, 45.7480)::geography,
    'seed'
  ),
  (
    'Confluence Padel Sports',
    'Quai Saint-Vincent 89',
    'Lyon',
    ST_MakePoint(4.8244, 45.7301)::geography,
    'seed'
  ),
  (
    'Villeurbanne Padel Club',
    'Rue du Dauphiné 201',
    'Villeurbanne',
    ST_MakePoint(4.8893, 45.7743)::geography,
    'seed'
  ),
  (
    'Décines Padel Center',
    'Chemin de la Pousine 42',
    'Décines-Charpieu',
    ST_MakePoint(4.9542, 45.7605)::geography,
    'seed'
  ),
  (
    'Saint-Fons Padel Club',
    'Avenue Michelet 123',
    'Saint-Fons',
    ST_MakePoint(4.8133, 45.7064)::geography,
    'seed'
  ),
  -- MARSEILLE
  (
    'Marseille Padel Arena',
    'Avenue du Prado 500',
    'Marseille',
    ST_MakePoint(5.3811, 43.2740)::geography,
    'seed'
  ),
  (
    'Vieux Port Padel Club',
    'Rue Cadet 67',
    'Marseille',
    ST_MakePoint(5.3614, 43.2955)::geography,
    'seed'
  ),
  (
    'Endoume Padel Sports',
    'Boulevard de la Corniche 234',
    'Marseille',
    ST_MakePoint(5.3452, 43.2681)::geography,
    'seed'
  ),
  (
    'Plan-de-Cuques Padel Club',
    'Route de la Bouilladisse 78',
    'Plan-de-Cuques',
    ST_MakePoint(5.4123, 43.3245)::geography,
    'seed'
  ),
  (
    'Martigues Padel Club',
    'Boulevard du Docteur Lombard 45',
    'Martigues',
    ST_MakePoint(5.1756, 43.3125)::geography,
    'seed'
  ),
  -- TOULOUSE
  (
    'Toulouse Padel Club',
    'Avenue de Grande Bretagne 88',
    'Toulouse',
    ST_MakePoint(1.4437, 43.6047)::geography,
    'seed'
  ),
  (
    'Rangueil Padel Sports',
    'Rue du Professeur Mauries 156',
    'Toulouse',
    ST_MakePoint(1.5021, 43.5561)::geography,
    'seed'
  ),
  (
    'Blagnac Padel Center',
    'Route de Toulouse 201',
    'Blagnac',
    ST_MakePoint(1.3956, 43.6428)::geography,
    'seed'
  ),
  (
    'Colomiers Padel Club',
    'Rue du Lac 34',
    'Colomiers',
    ST_MakePoint(1.3312, 43.5808)::geography,
    'seed'
  ),
  -- NICE
  (
    'Nice Padel Club',
    'Promenade des Anglais 892',
    'Nice',
    ST_MakePoint(7.2570, 43.7034)::geography,
    'seed'
  ),
  (
    'Côte d''Azur Padel',
    'Boulevard de la Madeleine 45',
    'Nice',
    ST_MakePoint(7.2680, 43.7102)::geography,
    'seed'
  ),
  (
    'Antibes Padel Club',
    'Boulevard du Littoral 123',
    'Antibes',
    ST_MakePoint(7.1228, 43.5808)::geography,
    'seed'
  ),
  (
    'Cannes Padel Sports',
    'Boulevard de la Croisette 250',
    'Cannes',
    ST_MakePoint(7.0176, 43.5527)::geography,
    'seed'
  ),
  (
    'Vallauris Padel Club',
    'Avenue Maurice Chevalier 67',
    'Vallauris',
    ST_MakePoint(7.0568, 43.5700)::geography,
    'seed'
  ),
  -- BORDEAUX
  (
    'Bordeaux Padel Club',
    'Quai de Paludate 156',
    'Bordeaux',
    ST_MakePoint(-0.5498, 44.8520)::geography,
    'seed'
  ),
  (
    'Merignac Padel Center',
    'Boulevard de Verdun 45',
    'Merignac',
    ST_MakePoint(-0.6435, 44.8342)::geography,
    'seed'
  ),
  (
    'Pessac Padel Club',
    'Route de Bayonne 89',
    'Pessac',
    ST_MakePoint(-0.6133, 44.7947)::geography,
    'seed'
  ),
  (
    'Talence Padel Sports',
    'Rue Jean Jaurès 201',
    'Talence',
    ST_MakePoint(-0.5752, 44.7892)::geography,
    'seed'
  ),
  -- LILLE
  (
    'Lille Padel Club',
    'Rue de Béthune 234',
    'Lille',
    ST_MakePoint(3.0573, 50.6292)::geography,
    'seed'
  ),
  (
    'Roubaix Padel Center',
    'Rue Marcelin Berthelot 78',
    'Roubaix',
    ST_MakePoint(3.1738, 50.6923)::geography,
    'seed'
  ),
  (
    'Tourcoing Padel Club',
    'Rue du Général de Gaulle 123',
    'Tourcoing',
    ST_MakePoint(3.1547, 50.7246)::geography,
    'seed'
  ),
  (
    'Villeneuve d''Ascq Padel',
    'Rue de l''Université 45',
    'Villeneuve-d''Ascq',
    ST_MakePoint(3.1589, 50.6117)::geography,
    'seed'
  ),
  -- NANTES
  (
    'Nantes Padel Club',
    'Quai de Versailles 167',
    'Nantes',
    ST_MakePoint(-1.5536, 47.2184)::geography,
    'seed'
  ),
  (
    'Saint-Herblain Padel',
    'Boulevard des Vieilles Douves 89',
    'Saint-Herblain',
    ST_MakePoint(-1.6145, 47.2339)::geography,
    'seed'
  ),
  (
    'Saint-Sébastien-sur-Loire Padel',
    'Boulevard René Descartes 45',
    'Saint-Sébastien-sur-Loire',
    ST_MakePoint(-1.5174, 47.2085)::geography,
    'seed'
  ),
  -- STRASBOURG
  (
    'Strasbourg Padel Club',
    'Avenue de la Paix 123',
    'Strasbourg',
    ST_MakePoint(7.7519, 48.5734)::geography,
    'seed'
  ),
  (
    'Illkirch Padel Center',
    'Rue de Mayence 67',
    'Illkirch-Graffenstaden',
    ST_MakePoint(7.7889, 48.5245)::geography,
    'seed'
  ),
  (
    'Hoenheim Padel Club',
    'Rue de l''Etuve 89',
    'Hoenheim',
    ST_MakePoint(7.7643, 48.6128)::geography,
    'seed'
  ),
  -- MONTPELLIER
  (
    'Montpellier Padel Club',
    'Place de la Comedie 234',
    'Montpellier',
    ST_MakePoint(3.8767, 43.6108)::geography,
    'seed'
  ),
  (
    'Lattes Padel Sports',
    'Rue de l''Université 156',
    'Lattes',
    ST_MakePoint(3.9542, 43.5901)::geography,
    'seed'
  ),
  (
    'Pérols Padel Club',
    'Rue de la Gare 45',
    'Pérols',
    ST_MakePoint(3.9801, 43.5632)::geography,
    'seed'
  ),
  -- GRENOBLE
  (
    'Grenoble Padel Club',
    'Avenue de Vizille 178',
    'Grenoble',
    ST_MakePoint(5.7245, 45.1885)::geography,
    'seed'
  ),
  (
    'Meylan Padel Center',
    'Rue de la République 67',
    'Meylan',
    ST_MakePoint(5.7734, 45.2159)::geography,
    'seed'
  ),
  (
    'Échirolles Padel Club',
    'Boulevard de Stalingrad 89',
    'Échirolles',
    ST_MakePoint(5.7156, 45.1559)::geography,
    'seed'
  ),
  -- ANNECY
  (
    'Annecy Padel Club',
    'Rue de la Paix 45',
    'Annecy',
    ST_MakePoint(6.1293, 45.8994)::geography,
    'seed'
  ),
  (
    'Seynod Padel Center',
    'Avenue de Genève 123',
    'Seynod',
    ST_MakePoint(6.1245, 45.8721)::geography,
    'seed'
  ),
  -- AVIGNON & SOUTH
  (
    'Avignon Padel Club',
    'Boulevard Saint-Ruf 89',
    'Avignon',
    ST_MakePoint(4.8057, 43.9429)::geography,
    'seed'
  ),
  (
    'Aix-en-Provence Padel Club',
    'Avenue de Mirabeau 201',
    'Aix-en-Provence',
    ST_MakePoint(5.4455, 43.5298)::geography,
    'seed'
  ),
  (
    'Nîmes Padel Center',
    'Boulevard Alphonse Daudet 45',
    'Nîmes',
    ST_MakePoint(4.3576, 43.8345)::geography,
    'seed'
  ),
  (
    'Perpignan Padel Club',
    'Boulevard Jean Bourrat 78',
    'Perpignan',
    ST_MakePoint(2.8951, 42.6976)::geography,
    'seed'
  ),
  -- NORTHERN CITIES
  (
    'Dijon Padel Club',
    'Rue Rameau 123',
    'Dijon',
    ST_MakePoint(5.0414, 47.3220)::geography,
    'seed'
  ),
  (
    'Rennes Padel Club',
    'Rue d''Isly 89',
    'Rennes',
    ST_MakePoint(-1.6743, 48.1173)::geography,
    'seed'
  ),
  (
    'Rouen Padel Center',
    'Rue Jeanne d''Arc 45',
    'Rouen',
    ST_MakePoint(1.0993, 49.4432)::geography,
    'seed'
  ),
  (
    'Tours Padel Club',
    'Rue Colbert 156',
    'Tours',
    ST_MakePoint(0.6841, 47.3941)::geography,
    'seed'
  ),
  (
    'Amiens Padel Club',
    'Rue de la République 78',
    'Amiens',
    ST_MakePoint(2.2988, 49.8945)::geography,
    'seed'
  ),
  (
    'Le Havre Padel Center',
    'Boulevard de la République 123',
    'Le Havre',
    ST_MakePoint(0.1078, 49.5006)::geography,
    'seed'
  ),
  (
    'Orléans Padel Club',
    'Rue Royale 89',
    'Orléans',
    ST_MakePoint(1.9045, 47.9029)::geography,
    'seed'
  ),
  -- WESTERN CITIES
  (
    'Angers Padel Club',
    'Boulevard de la Laiterie 45',
    'Angers',
    ST_MakePoint(-0.5475, 47.4745)::geography,
    'seed'
  ),
  (
    'Brest Padel Center',
    'Rue de Siam 67',
    'Brest',
    ST_MakePoint(-4.4853, 48.3906)::geography,
    'seed'
  ),
  (
    'Quimper Padel Club',
    'Avenue de la Gare 89',
    'Quimper',
    ST_MakePoint(-4.0994, 47.9958)::geography,
    'seed'
  ),
  -- EASTERN CITIES
  (
    'Metz Padel Club',
    'Avenue André Maginot 123',
    'Metz',
    ST_MakePoint(6.1754, 49.1193)::geography,
    'seed'
  ),
  (
    'Nancy Padel Center',
    'Rue Stanislaus 45',
    'Nancy',
    ST_MakePoint(6.1848, 48.6922)::geography,
    'seed'
  ),
  (
    'Besançon Padel Club',
    'Rue de la République 78',
    'Besançon',
    ST_MakePoint(6.0227, 47.2379)::geography,
    'seed'
  ),
  -- CENTRAL EASTERN
  (
    'Saint-Étienne Padel Club',
    'Rue de Marengo 156',
    'Saint-Étienne',
    ST_MakePoint(4.3894, 45.4333)::geography,
    'seed'
  ),
  (
    'Clermont-Ferrand Padel Club',
    'Rue Blaise Pascal 89',
    'Clermont-Ferrand',
    ST_MakePoint(3.0873, 45.7772)::geography,
    'seed'
  ),
  (
    'Limoges Padel Center',
    'Avenue Jean Monnet 45',
    'Limoges',
    ST_MakePoint(1.2543, 45.8347)::geography,
    'seed'
  )
ON CONFLICT DO NOTHING;
