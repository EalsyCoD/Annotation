import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Article } from '../models/article.model';
import { TextAnnotation } from '../models/annotation.model';

const STORAGE_KEY = 'text-annotation-app.articles.v1';

@Injectable({
  providedIn: 'root'
})
export class ArticleStorageService {
  private readonly articlesSubject = new BehaviorSubject<Article[]>(this.readAll());
  readonly articles$ = this.articlesSubject.asObservable();

  getAll(): Article[] {
    return this.articlesSubject.value;
  }

  createArticle(title: string, content: string): Article {
    const timestamp = new Date().toISOString();
    const article: Article = {
      id: crypto.randomUUID(),
      title: title.trim() || 'Без названия',
      content,
      annotations: [],
      createdAt: timestamp,
      updatedAt: timestamp
    };

    const next = [article, ...this.getAll()];
    this.persist(next);
    return article;
  }

  updateArticle(articleId: string, payload: Pick<Article, 'title' | 'content'>): Article | null {
    let updatedArticle: Article | null = null;
    const next = this.getAll().map((article) => {
      if (article.id !== articleId) {
        return article;
      }

      updatedArticle = {
        ...article,
        title: payload.title.trim() || 'Без названия',
        content: payload.content,
        updatedAt: new Date().toISOString()
      };
      return updatedArticle;
    });

    this.persist(next);
    return updatedArticle;
  }

  updateAnnotations(articleId: string, annotations: TextAnnotation[]): Article | null {
    let updatedArticle: Article | null = null;
    const sorted = [...annotations].sort((a, b) => a.start - b.start);
    const next = this.getAll().map((article) => {
      if (article.id !== articleId) {
        return article;
      }

      updatedArticle = {
        ...article,
        annotations: sorted,
        updatedAt: new Date().toISOString()
      };
      return updatedArticle;
    });

    this.persist(next);
    return updatedArticle;
  }

  deleteArticle(articleId: string): void {
    const next = this.getAll().filter((article) => article.id !== articleId);
    this.persist(next);
  }

  private persist(articles: Article[]): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(articles));
    this.articlesSubject.next(articles);
  }

  private readAll(): Article[] {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    try {
      const parsed = JSON.parse(raw) as Article[];
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed.map((entry) => ({
        ...entry,
        annotations: Array.isArray(entry.annotations) ? entry.annotations : []
      }));
    } catch {
      return [];
    }
  }
}
