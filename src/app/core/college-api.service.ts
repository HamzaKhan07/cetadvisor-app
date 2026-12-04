import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import {
  ApiResponse,
  CollegeCutoff,
  CollegeDetails,
  CollegeListRequest,
  CollegeName,
  PastCutoffYear
} from './college-api.models';

const API_BASE_URL = 'https://cetadvisor-server.vercel.app';

@Injectable({ providedIn: 'root' })
export class CollegeApiService {
  private readonly http = inject(HttpClient);

  getCourses(): Observable<string[]> {
    return this.getUniqueValues('getUniqueCourses', 'courseName');
  }

  getPlaces(): Observable<string[]> {
    return this.getUniqueValues('getUniquePlaces', 'place');
  }

  getCategories(): Observable<string[]> {
    return this.getUniqueValues('getUniqueNormalizedCategories', 'normalizedCategory');
  }

  getGenders(): Observable<string[]> {
    return this.getUniqueValues('getUniqueGenders', 'gender');
  }

  getQuotas(): Observable<string[]> {
    return this.getUniqueValues('getUniqueQuotas', 'quota');
  }

  getCollegeStatuses(): Observable<string[]> {
    return this.getUniqueValues('getUniqueCollegeStatuses', 'status');
  }

  /** Colleges the student qualifies for, in preference order (highest cutoff first). */
  getCollegeList(request: CollegeListRequest): Observable<CollegeCutoff[]> {
    return this.http
      .post<ApiResponse<CollegeCutoff>>(`${API_BASE_URL}/getCollegeListFromPerc`, request)
      .pipe(map(unwrap));
  }

  getCollegeNames(): Observable<CollegeName[]> {
    return this.http.get<ApiResponse<CollegeName>>(`${API_BASE_URL}/getCollegeNames`).pipe(map(unwrap));
  }

  /** Cutoffs for every course and category of one college. Errors if the college is not found. */
  getCollegeDetails(college: CollegeName): Observable<CollegeDetails> {
    const body = { collegeId: college.collegeId, collegeName: college.collegeName };
    return this.http.post<ApiResponse<CollegeDetails>>(`${API_BASE_URL}/getCollegeDetailsFromNameAndId`, body).pipe(
      map(unwrap),
      map(details => {
        const match = details.find(d => d.collegeId === college.collegeId) ?? details[0];
        if (!match) throw new Error(`No details for college ${college.collegeId}`);
        return match;
      })
    );
  }

  /** Latest admission year the cutoff data covers, e.g. "2025-26". Unlike other endpoints, `year` is top-level. */
  getLatestCutoffYear(): Observable<string> {
    return this.http
      .get<{ status: string; year?: string }>(`${API_BASE_URL}/prevCutoffs/getLatestPrevCutoffYear`)
      .pipe(
        map(response => {
          if (response.status !== 'success' || !response.year) {
            throw new Error(`No latest cutoff year (status "${response.status}")`);
          }
          return response.year;
        })
      );
  }

  /** Official cutoff PDFs per year and CAP round, in the order the API lists them (latest first). */
  getPastCutoffs(): Observable<PastCutoffYear[]> {
    return this.http.get<ApiResponse<PastCutoffYear>>(`${API_BASE_URL}/prevCutoffs/getPrevCutoffs`).pipe(
      map(unwrap),
      map(years => years.map(y => ({ ...y, capRounds: (y.capRounds ?? []).filter(r => !!r.link) })))
    );
  }

  /** Fetches a `getUnique*` lookup and flattens it to its values, dropping null/blank entries. */
  private getUniqueValues<K extends string>(endpoint: string, key: K): Observable<string[]> {
    return this.http.get<ApiResponse<Record<K, string | null>>>(`${API_BASE_URL}/${endpoint}`).pipe(
      map(unwrap),
      map(items =>
        items
          .map(item => item[key])
          .filter((value): value is string => typeof value === 'string' && value.trim() !== '')
      )
    );
  }
}

function unwrap<T>(response: ApiResponse<T>): T[] {
  if (response.status !== 'success') {
    throw new Error(`API responded with status "${response.status}"`);
  }
  return response.data ?? [];
}
