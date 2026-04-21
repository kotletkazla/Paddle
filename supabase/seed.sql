-- Seed data for development testing
-- Run AFTER the migration. Requires two auth users to exist first.
-- Update the UUIDs to match real auth.users entries.

/*
INSERT INTO public.profiles (id, username, display_name, location_name, location, skill_level)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'alex_padel', 'Alex García', 'Barcelona, Spain',
   ST_MakePoint(2.1734, 41.3851)::geography, 'advanced'),
  ('00000000-0000-0000-0000-000000000002', 'sara_smith', 'Sara Smith', 'Barcelona, Spain',
   ST_MakePoint(2.1900, 41.3900)::geography, 'intermediate');
*/

INSERT INTO public.venues (name, address, city, location, provider_source)
VALUES
  (
    'Padel Barcelona Center',
    'Carrer de Mallorca 210',
    'Barcelona',
    ST_MakePoint(2.1676, 41.3921)::geography,
    'seed'
  ),
  (
    'Raval Padel Club',
    'Carrer de la Cera 45',
    'Barcelona',
    ST_MakePoint(2.1703, 41.3808)::geography,
    'seed'
  ),
  (
    'Diagonal Indoor Courts',
    'Avinguda Diagonal 512',
    'Barcelona',
    ST_MakePoint(2.1341, 41.3909)::geography,
    'seed'
  ),
  (
    'Gracia Padel House',
    'Travessera de Gracia 221',
    'Barcelona',
    ST_MakePoint(2.1554, 41.4034)::geography,
    'seed'
  ),
  (
    'Sants Paddle Club',
    'Carrer de Sants 410',
    'Barcelona',
    ST_MakePoint(2.1417, 41.3779)::geography,
    'seed'
  ),
  (
    'Eixample Courts',
    'Carrer de Valencia 318',
    'Barcelona',
    ST_MakePoint(2.1632, 41.3901)::geography,
    'seed'
  ),
  (
    'Madrid Central Padel',
    'Calle de Alcala 115',
    'Madrid',
    ST_MakePoint(-3.6905, 40.4217)::geography,
    'seed'
  ),
  (
    'Chamberi Padel Club',
    'Calle de Fuencarral 150',
    'Madrid',
    ST_MakePoint(-3.7029, 40.4341)::geography,
    'seed'
  ),
  (
    'Valencia Beach Padel',
    'Avinguda del Port 260',
    'Valencia',
    ST_MakePoint(-0.3345, 39.4637)::geography,
    'seed'
  ),
  (
    'Seville Padel Lounge',
    'Calle Luis Montoto 121',
    'Seville',
    ST_MakePoint(-5.9793, 37.3875)::geography,
    'seed'
  )
ON CONFLICT DO NOTHING;
