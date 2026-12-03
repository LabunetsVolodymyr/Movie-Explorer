import type { Movie } from '@/features/movies/model/types';

export interface RatedMovie extends Movie {
  myRating: number;
}
