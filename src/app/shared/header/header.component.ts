import { Component, HostListener } from '@angular/core';

interface NavLink {
  label: string;
  path: string;
}

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent {
  readonly navLinks: NavLink[] = [
    { label: 'Preference List', path: '/preference-list' },
    { label: 'Admission Chances', path: '/admission-chances' },
    { label: 'Past Cutoffs', path: '/past-cutoffs' }
  ];

  menuOpen = false;

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  closeMenu(): void {
    this.menuOpen = false;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeMenu();
  }
}
