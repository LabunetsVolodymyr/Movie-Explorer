import type { Movie } from '@/features/movies/model/types';

export interface Person {
  id: number;
  name: string;
  biography: string;
  birthday: string | null;
  deathday: string | null;
  placeOfBirth: string | null;
  department: string;
  photoUrl: string | null;
}

export interface PersonMovieRole {
  movie: Movie;
  role: string;
}
