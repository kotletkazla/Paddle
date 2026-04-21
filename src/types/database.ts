export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';
export type MatchStatus = 'pending' | 'accepted' | 'declined' | 'completed' | 'cancelled';
export type NotificationType =
  | 'challenge_received'
  | 'challenge_accepted'
  | 'challenge_declined'
  | 'match_result'
  | 'new_follower'
  | 'endorsement'
  | 'message_received';

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  location_name: string | null;
  preferred_venue_id: string | null;
  skill_level: SkillLevel;
  expo_push_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface Match {
  id: string;
  challenger_id: string;
  opponent_id: string;
  venue_id: string | null;
  winner_id: string | null;
  status: MatchStatus;
  result_submitted_by: string | null;
  message: string | null;
  played_at: string | null;
  created_at: string;
}

export interface Venue {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  provider_source: string | null;
  provider_place_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface SuggestedVenue {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  distance_from_challenger_km: number | null;
  distance_from_opponent_km: number | null;
  total_distance_km: number;
}

export interface Follow {
  follower_id: string;
  following_id: string;
  created_at: string;
}

export interface Endorsement {
  endorser_id: string;
  endorsed_id: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  payload: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}

export interface Conversation {
  id: string;
  user_a: string;
  user_b: string;
  created_from_match_id: string | null;
  participants_key: string;
  last_message_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface ConversationWithOpponent extends Conversation {
  opponent: Pick<Profile, 'id' | 'username' | 'display_name' | 'avatar_url'>;
  match_id: string | null;
  last_message: Message | null;
  unread_count: number;
}

export interface MessageWithSender extends Message {
  sender: Pick<Profile, 'id' | 'display_name' | 'avatar_url'>;
}

export interface PlayerStats {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  location_name: string | null;
  skill_level: SkillLevel;
  wins: number;
  losses: number;
  total_matches: number;
  followers_count: number;
  following_count: number;
  endorsements_count: number;
}

export interface NearbyPlayer extends PlayerStats {
  distance_km: number;
}

// Joined match with player profile info
export interface MatchWithProfiles extends Match {
  challenger: Pick<Profile, 'id' | 'username' | 'display_name' | 'avatar_url'>;
  opponent: Pick<Profile, 'id' | 'username' | 'display_name' | 'avatar_url'>;
  venue?: Pick<Venue, 'id' | 'name' | 'address' | 'city'> | null;
  winner?: Pick<Profile, 'id' | 'username' | 'display_name'> | null;
}

// For Supabase createClient generic — simplified
export type Database = {
  public: {
    Tables: {
      [key: string]: {
        Row: any;
        Insert: any;
        Update: any;
        Relationships: any[];
      };
    };
    Views: {
      [key: string]: { Row: any };
    };
    Functions: {
      [key: string]: {
        Args: any;
        Returns: any;
      };
    };
  };
};
