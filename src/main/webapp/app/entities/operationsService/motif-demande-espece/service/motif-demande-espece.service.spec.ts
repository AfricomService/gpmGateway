import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

import { IMotifDemandeEspece } from '../motif-demande-espece.model';
import { sampleWithRequiredData, sampleWithNewData, sampleWithPartialData, sampleWithFullData } from '../motif-demande-espece.test-samples';

import { MotifDemandeEspeceService } from './motif-demande-espece.service';

const requireRestSample: IMotifDemandeEspece = {
  ...sampleWithRequiredData,
};

describe('MotifDemandeEspece Service', () => {
  let service: MotifDemandeEspeceService;
  let httpMock: HttpTestingController;
  let expectedResult: IMotifDemandeEspece | IMotifDemandeEspece[] | boolean | null;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });
    expectedResult = null;
    service = TestBed.inject(MotifDemandeEspeceService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  describe('Service methods', () => {
    it('should find an element', () => {
      const returnedFromService = { ...requireRestSample };
      const expected = { ...sampleWithRequiredData };

      service.find(123).subscribe(resp => (expectedResult = resp.body));

      const req = httpMock.expectOne({ method: 'GET' });
      req.flush(returnedFromService);
      expect(expectedResult).toMatchObject(expected);
    });

    it('should create a MotifDemandeEspece', () => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const motifDemandeEspece = { ...sampleWithNewData };
      const returnedFromService = { ...requireRestSample };
      const expected = { ...sampleWithRequiredData };

      service.create(motifDemandeEspece).subscribe(resp => (expectedResult = resp.body));

      const req = httpMock.expectOne({ method: 'POST' });
      req.flush(returnedFromService);
      expect(expectedResult).toMatchObject(expected);
    });

    it('should update a MotifDemandeEspece', () => {
      const motifDemandeEspece = { ...sampleWithRequiredData };
      const returnedFromService = { ...requireRestSample };
      const expected = { ...sampleWithRequiredData };

      service.update(motifDemandeEspece).subscribe(resp => (expectedResult = resp.body));

      const req = httpMock.expectOne({ method: 'PUT' });
      req.flush(returnedFromService);
      expect(expectedResult).toMatchObject(expected);
    });

    it('should partial update a MotifDemandeEspece', () => {
      const patchObject = { ...sampleWithPartialData };
      const returnedFromService = { ...requireRestSample };
      const expected = { ...sampleWithRequiredData };

      service.partialUpdate(patchObject).subscribe(resp => (expectedResult = resp.body));

      const req = httpMock.expectOne({ method: 'PATCH' });
      req.flush(returnedFromService);
      expect(expectedResult).toMatchObject(expected);
    });

    it('should return a list of MotifDemandeEspece', () => {
      const returnedFromService = { ...requireRestSample };

      const expected = { ...sampleWithRequiredData };

      service.query().subscribe(resp => (expectedResult = resp.body));

      const req = httpMock.expectOne({ method: 'GET' });
      req.flush([returnedFromService]);
      httpMock.verify();
      expect(expectedResult).toMatchObject([expected]);
    });

    it('should delete a MotifDemandeEspece', () => {
      const expected = true;

      service.delete(123).subscribe(resp => (expectedResult = resp.ok));

      const req = httpMock.expectOne({ method: 'DELETE' });
      req.flush({ status: 200 });
      expect(expectedResult).toBe(expected);
    });

    describe('addMotifDemandeEspeceToCollectionIfMissing', () => {
      it('should add a MotifDemandeEspece to an empty array', () => {
        const motifDemandeEspece: IMotifDemandeEspece = sampleWithRequiredData;
        expectedResult = service.addMotifDemandeEspeceToCollectionIfMissing([], motifDemandeEspece);
        expect(expectedResult).toHaveLength(1);
        expect(expectedResult).toContain(motifDemandeEspece);
      });

      it('should not add a MotifDemandeEspece to an array that contains it', () => {
        const motifDemandeEspece: IMotifDemandeEspece = sampleWithRequiredData;
        const motifDemandeEspeceCollection: IMotifDemandeEspece[] = [
          {
            ...motifDemandeEspece,
          },
          sampleWithPartialData,
        ];
        expectedResult = service.addMotifDemandeEspeceToCollectionIfMissing(motifDemandeEspeceCollection, motifDemandeEspece);
        expect(expectedResult).toHaveLength(2);
      });

      it("should add a MotifDemandeEspece to an array that doesn't contain it", () => {
        const motifDemandeEspece: IMotifDemandeEspece = sampleWithRequiredData;
        const motifDemandeEspeceCollection: IMotifDemandeEspece[] = [sampleWithPartialData];
        expectedResult = service.addMotifDemandeEspeceToCollectionIfMissing(motifDemandeEspeceCollection, motifDemandeEspece);
        expect(expectedResult).toHaveLength(2);
        expect(expectedResult).toContain(motifDemandeEspece);
      });

      it('should add only unique MotifDemandeEspece to an array', () => {
        const motifDemandeEspeceArray: IMotifDemandeEspece[] = [sampleWithRequiredData, sampleWithPartialData, sampleWithFullData];
        const motifDemandeEspeceCollection: IMotifDemandeEspece[] = [sampleWithRequiredData];
        expectedResult = service.addMotifDemandeEspeceToCollectionIfMissing(motifDemandeEspeceCollection, ...motifDemandeEspeceArray);
        expect(expectedResult).toHaveLength(3);
      });

      it('should accept varargs', () => {
        const motifDemandeEspece: IMotifDemandeEspece = sampleWithRequiredData;
        const motifDemandeEspece2: IMotifDemandeEspece = sampleWithPartialData;
        expectedResult = service.addMotifDemandeEspeceToCollectionIfMissing([], motifDemandeEspece, motifDemandeEspece2);
        expect(expectedResult).toHaveLength(2);
        expect(expectedResult).toContain(motifDemandeEspece);
        expect(expectedResult).toContain(motifDemandeEspece2);
      });

      it('should accept null and undefined values', () => {
        const motifDemandeEspece: IMotifDemandeEspece = sampleWithRequiredData;
        expectedResult = service.addMotifDemandeEspeceToCollectionIfMissing([], null, motifDemandeEspece, undefined);
        expect(expectedResult).toHaveLength(1);
        expect(expectedResult).toContain(motifDemandeEspece);
      });

      it('should return initial array if no MotifDemandeEspece is added', () => {
        const motifDemandeEspeceCollection: IMotifDemandeEspece[] = [sampleWithRequiredData];
        expectedResult = service.addMotifDemandeEspeceToCollectionIfMissing(motifDemandeEspeceCollection, undefined, null);
        expect(expectedResult).toEqual(motifDemandeEspeceCollection);
      });
    });

    describe('compareMotifDemandeEspece', () => {
      it('Should return true if both entities are null', () => {
        const entity1 = null;
        const entity2 = null;

        const compareResult = service.compareMotifDemandeEspece(entity1, entity2);

        expect(compareResult).toEqual(true);
      });

      it('Should return false if one entity is null', () => {
        const entity1 = { id: 123 };
        const entity2 = null;

        const compareResult1 = service.compareMotifDemandeEspece(entity1, entity2);
        const compareResult2 = service.compareMotifDemandeEspece(entity2, entity1);

        expect(compareResult1).toEqual(false);
        expect(compareResult2).toEqual(false);
      });

      it('Should return false if primaryKey differs', () => {
        const entity1 = { id: 123 };
        const entity2 = { id: 456 };

        const compareResult1 = service.compareMotifDemandeEspece(entity1, entity2);
        const compareResult2 = service.compareMotifDemandeEspece(entity2, entity1);

        expect(compareResult1).toEqual(false);
        expect(compareResult2).toEqual(false);
      });

      it('Should return false if primaryKey matches', () => {
        const entity1 = { id: 123 };
        const entity2 = { id: 123 };

        const compareResult1 = service.compareMotifDemandeEspece(entity1, entity2);
        const compareResult2 = service.compareMotifDemandeEspece(entity2, entity1);

        expect(compareResult1).toEqual(true);
        expect(compareResult2).toEqual(true);
      });
    });
  });

  afterEach(() => {
    httpMock.verify();
  });
});
