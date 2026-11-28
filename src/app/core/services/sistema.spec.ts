import { TestBed } from '@angular/core/testing';
import { Sistema } from './sistema';

describe('Sistema', () => {
  let service: Sistema;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Sistema);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
