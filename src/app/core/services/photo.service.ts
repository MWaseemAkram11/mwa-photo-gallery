import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { isPlatformBrowser, isPlatformServer } from '@angular/common';
import { HttpHeaders } from '@angular/common/http';
import { TransferState, makeStateKey } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import {
  tap,
  catchError,
  retry,
  delay,
  mergeMap,
  retryWhen,
  take,
  map
} from 'rxjs/operators';
import { Photo } from './clustering.service';

const PHOTOS_KEY = makeStateKey<Photo[]>('photos');
const API_URL = 'https://jsonplaceholder.typicode.com/photos';

interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
}

/**
 * Photo Data Service
 * 
 * Handles:
 * - SSR-compatible data fetching with TransferState
 * - Exponential backoff retry logic (max 4 retries)
 * - 429 rate limit handling with retry-after
 * - Comprehensive error handling and logging
 * - Observable-based reactive patterns
 */
@Injectable({
  providedIn: 'root'
})
export class PhotoService {
  private http = inject(HttpClient);
  private transferState = inject(TransferState);
  private platformId = inject(PLATFORM_ID);

  private readonly retryConfig: RetryConfig = {
    maxRetries: 4,
    baseDelay: 1000, // Start with 1 second
    maxDelay: 16000  // Cap at 16 seconds
  };

  /**
   * Fetch photos with SSR support
   * Uses TransferState to prevent duplicate API calls
   */
  getPhotos(): Observable<Photo[]> {
    // On browser, check if data was transferred from server
    if (isPlatformBrowser(this.platformId)) {
      const cached = this.transferState.get(PHOTOS_KEY, null);
      if (cached) {
        console.log('[PhotoService] Using transferred state from SSR');
        this.transferState.remove(PHOTOS_KEY);
        return of(cached);
      }
    }

    console.log('[PhotoService] Fetching photos from API');

    return this.http.get<Photo[]>(API_URL).pipe(
      // TRANSFORM: Map broken placeholder URLs to reliable Picsum images
      map(photos => photos.map(photo => ({
        ...photo,
        // Use photo.id as seed for consistent images
        url: `https://picsum.photos/id/${photo.id}/1200/800`,
        thumbnailUrl: `https://picsum.photos/id/${photo.id}/400/300`
      }))),

      // Store in TransferState for SSR hydration
      tap(photos => {
        if (isPlatformServer(this.platformId)) {
          console.log('[PhotoService] Storing photos in TransferState');
          this.transferState.set(PHOTOS_KEY, photos);
        }
      }),

      // Exponential backoff retry with rate limit handling
      retryWhen(errors => this.exponentialBackoff(errors)),

      // Global error handler
      catchError(this.handleError)
    );
  }

  /**
   * Get single photo by ID
   * Also uses TransferState optimization
   */
  getPhotoById(id: number): Observable<Photo | undefined> {
    return this.getPhotos().pipe(
      // Use map to transform Photo[] to Photo | undefined
      // Find the photo with the given id
      map(photos => photos.find(p => p.id === id)),
      catchError(this.handleError)
    );
  }

  /**
   * Exponential Backoff Retry Strategy
   * 
   * Implements sophisticated retry logic:
   * - Exponential delay: baseDelay * 2^(attemptNumber)
   * - Jitter: ±25% randomization to prevent thundering herd
   * - Rate limit awareness: respects Retry-After header
   * - Max retries: 4 attempts (5 total tries)
   * 
   * Formula: delay = min(baseDelay * 2^attempt * jitter, maxDelay)
   * where jitter = random(0.75, 1.25)
   */
  private exponentialBackoff(errors: Observable<HttpErrorResponse>): Observable<number> {
    return errors.pipe(
      mergeMap((error, attempt) => {
        // Check if we've exceeded max retries
        if (attempt >= this.retryConfig.maxRetries) {
          console.error('[PhotoService] Max retries exceeded');
          return throwError(() => error);
        }

        // Handle 429 Rate Limit with Retry-After header
        if (error.status === 429) {
          const retryAfter = error.headers.get('Retry-After');
          const retryDelay = retryAfter
            ? parseInt(retryAfter, 10) * 1000
            : this.calculateBackoffDelay(attempt);

          console.warn(
            `[PhotoService] Rate limited. Retrying after ${retryDelay}ms (attempt ${attempt + 1}/${this.retryConfig.maxRetries})`
          );

          return of(retryDelay).pipe(delay(retryDelay));
        }

        // For other errors, use exponential backoff
        if (this.isRetryableError(error)) {
          const backoffDelay = this.calculateBackoffDelay(attempt);
          console.warn(
            `[PhotoService] Retryable error (${error.status}). Retrying after ${backoffDelay}ms (attempt ${attempt + 1}/${this.retryConfig.maxRetries})`
          );

          return of(backoffDelay).pipe(delay(backoffDelay));
        }

        // Non-retryable error, fail immediately
        return throwError(() => error);
      }),
      take(this.retryConfig.maxRetries + 1)
    );
  }

  /**
   * Calculate exponential backoff delay with jitter
   * 
   * @param attempt - Current retry attempt (0-indexed)
   * @returns Delay in milliseconds
   */
  private calculateBackoffDelay(attempt: number): number {
    // Exponential: baseDelay * 2^attempt
    const exponentialDelay = this.retryConfig.baseDelay * Math.pow(2, attempt);

    // Add jitter: ±25% randomization
    const jitter = 0.75 + Math.random() * 0.5; // Range: 0.75 to 1.25
    const delayWithJitter = exponentialDelay * jitter;

    // Cap at maxDelay
    return Math.min(delayWithJitter, this.retryConfig.maxDelay);
  }

  /**
   * Determine if an HTTP error is retryable
   * 
   * Retryable errors:
   * - 429: Rate limit (handled specially)
   * - 500-599: Server errors
   * - 408: Request timeout
   * - Network errors (status 0)
   */
  private isRetryableError(error: HttpErrorResponse): boolean {
    return (
      error.status === 0 || // Network error
      error.status === 408 || // Timeout
      error.status === 429 || // Rate limit
      (error.status >= 500 && error.status < 600) // Server errors
    );
  }

  /**
   * Comprehensive error handler
   * Provides detailed error information for debugging
   */
  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'An error occurred while fetching photos';

    if (error.error instanceof ErrorEvent) {
      // Client-side or network error
      errorMessage = `Network error: ${error.error.message}`;
      console.error('[PhotoService] Network error:', error.error.message);
    } else {
      // Backend error
      switch (error.status) {
        case 0:
          errorMessage = 'Unable to connect to the server. Please check your internet connection.';
          break;
        case 429:
          errorMessage = 'Too many requests. Please try again later.';
          break;
        case 500:
        case 502:
        case 503:
        case 504:
          errorMessage = 'Server error. Please try again later.';
          break;
        default:
          errorMessage = `Server error (${error.status}): ${error.message}`;
      }

      console.error(
        '[PhotoService] Backend error:',
        `Status: ${error.status}`,
        `Message: ${error.message}`,
        `URL: ${error.url}`
      );
    }

    // Return user-friendly error
    return throwError(() => new Error(errorMessage));
  }

  /**
   * Simulate rate limit for testing (development only)
   * This helps verify retry logic works correctly
   */
  simulateRateLimit(): Observable<never> {
    const rateLimitError = new HttpErrorResponse({
      error: 'Rate limit exceeded',
      headers: new HttpHeaders({ 'Retry-After': '60' }),
      status: 429,
      statusText: 'Too Many Requests',
      url: API_URL
    });

    return throwError(() => rateLimitError);
  }
}