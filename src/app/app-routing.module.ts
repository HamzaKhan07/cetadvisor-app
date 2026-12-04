import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { LandingComponent } from './pages/landing/landing.component';
import { PreferenceListComponent } from './pages/preference-list/preference-list.component';
import { AdmissionChancesComponent } from './pages/admission-chances/admission-chances.component';
import { PastCutoffsComponent } from './pages/past-cutoffs/past-cutoffs.component';

const routes: Routes = [
  { path: '', component: LandingComponent, title: 'CETAdvisor – Find the Right Engineering College' },
  { path: 'preference-list', component: PreferenceListComponent, title: 'Preference List – CETAdvisor' },
  { path: 'admission-chances', component: AdmissionChancesComponent, title: 'Admission Chances – CETAdvisor' },
  { path: 'past-cutoffs', component: PastCutoffsComponent, title: 'Past Cutoffs – CETAdvisor' },
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'top' })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
