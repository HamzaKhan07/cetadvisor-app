import { provideHttpClient } from '@angular/common/http';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { HeaderComponent } from './shared/header/header.component';
import { ChanceCardComponent } from './shared/chance-card/chance-card.component';
import { LandingComponent } from './pages/landing/landing.component';
import { PreferenceListComponent } from './pages/preference-list/preference-list.component';
import { PreferenceResultsComponent } from './pages/preference-list/preference-results/preference-results.component';
import { MatchInfoComponent } from './pages/preference-list/match-info/match-info.component';
import { CollegeAutocompleteComponent } from './shared/college-autocomplete/college-autocomplete.component';
import { AdmissionChancesComponent } from './pages/admission-chances/admission-chances.component';
import { BranchBarsComponent } from './pages/admission-chances/branch-bars/branch-bars.component';
import { DistanceChartComponent } from './pages/admission-chances/distance-chart/distance-chart.component';
import { PastCutoffsComponent } from './pages/past-cutoffs/past-cutoffs.component';

@NgModule({
  declarations: [
    AppComponent,
    HeaderComponent,
    ChanceCardComponent,
    LandingComponent,
    PreferenceListComponent,
    PreferenceResultsComponent,
    MatchInfoComponent,
    CollegeAutocompleteComponent,
    AdmissionChancesComponent,
    BranchBarsComponent,
    DistanceChartComponent,
    PastCutoffsComponent
  ],
  imports: [
    BrowserModule,
    ReactiveFormsModule,
    AppRoutingModule
  ],
  providers: [provideHttpClient()],
  bootstrap: [AppComponent]
})
export class AppModule { }
