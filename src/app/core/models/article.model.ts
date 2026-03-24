import { TextAnnotation } from './annotation.model';

export interface Article {
  id: string;
  title: string;
  content: string;
  annotations: TextAnnotation[];
  createdAt: string;
  updatedAt: string;
}
