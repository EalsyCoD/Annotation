import { CommonModule } from '@angular/common';
import { Component, OnDestroy, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { Article } from '../../../../core/models/article.model';
import { TextAnnotation } from '../../../../core/models/annotation.model';
import { ArticleStorageService } from '../../../../core/services/article-storage.service';
import { AnnotationPanelComponent } from '../../components/annotation-panel/annotation-panel.component';
import { ArticleEditorComponent } from '../../components/article-editor/article-editor.component';
import { ArticleListComponent } from '../../components/article-list/article-list.component';

@Component({
  selector: 'app-article-workspace',
  imports: [CommonModule, ArticleListComponent, ArticleEditorComponent, AnnotationPanelComponent],
  templateUrl: './article-workspace.component.html',
  styleUrl: './article-workspace.component.scss'
})
export class ArticleWorkspaceComponent implements OnDestroy {
  private readonly storage = inject(ArticleStorageService);
  private readonly subscriptions = new Subscription();
  private hideStatusTimer: ReturnType<typeof setTimeout> | null = null;

  readonly articles = signal<Article[]>([]);
  readonly selectedArticleId = signal<string | null>(null);
  readonly status = signal('');
  readonly titleDraft = signal('');
  readonly contentDraft = signal('');

  constructor() {
    this.subscriptions.add(
      this.storage.articles$.subscribe((articles) => {
        this.articles.set(articles);

        const selectedId = this.selectedArticleId();
        if (!selectedId && articles.length > 0) {
          this.selectedArticleId.set(articles[0].id);
          this.syncDraftsFromArticle(articles[0]);
          return;
        }

        if (selectedId && !articles.some((item) => item.id === selectedId)) {
          const next = articles[0] ?? null;
          this.selectedArticleId.set(next?.id ?? null);
          this.syncDraftsFromArticle(next);
        }
      })
    );

    const initial = this.storage.getAll();
    if (initial.length > 0) {
      this.selectedArticleId.set(initial[0].id);
      this.syncDraftsFromArticle(initial[0]);
    }
  }

  ngOnDestroy(): void {
    this.clearStatusTimer();
    this.subscriptions.unsubscribe();
  }

  get selectedArticle(): Article | null {
    const id = this.selectedArticleId();
    if (!id) {
      return null;
    }
    return this.articles().find((article) => article.id === id) ?? null;
  }

  createArticle(): void {
    const newArticle = this.storage.createArticle('Новая статья', '');
    this.selectedArticleId.set(newArticle.id);
    this.showStatus('Статья создана.');
  }

  selectArticle(id: string): void {
    const article = this.articles().find((item) => item.id === id) ?? null;
    if (!article) {
      return;
    }
    this.selectedArticleId.set(id);
    this.syncDraftsFromArticle(article);
  }

  saveArticle(payload: { title: string; content: string }): void {
    const article = this.selectedArticle;
    if (!article) {
      return;
    }

    if (article.content !== payload.content && article.annotations.length > 0) {
      this.storage.updateAnnotations(article.id, []);
      this.showStatus('Текст изменен, предыдущие аннотации очищены.');
    }

    this.storage.updateArticle(article.id, payload);
    this.showStatus('Изменения сохранены.');
  }

  deleteArticle(id: string): void {
    const isConfirmed = confirm('Удалить статью? Это действие нельзя отменить.');
    if (!isConfirmed) {
      return;
    }
    this.storage.deleteArticle(id);
    this.showStatus('Статья удалена.');
  }

  addAnnotation(payload: { start: number; end: number; color: string; note: string }): void {
    const article = this.selectedArticle;
    if (!article) {
      return;
    }
    if (!this.contentDraft().trim()) {
      this.showStatus('Добавьте текст статьи, затем выделите фрагмент.');
      return;
    }

    const intersects = article.annotations.some(
      (item) => payload.start < item.end && payload.end > item.start
    );
    if (intersects) {
      this.showStatus('Пересекающиеся аннотации не поддерживаются.');
      return;
    }

    const annotation: TextAnnotation = {
      id: crypto.randomUUID(),
      start: payload.start,
      end: payload.end,
      color: payload.color,
      note: payload.note
    };
    this.storage.updateAnnotations(article.id, [...article.annotations, annotation]);
    this.showStatus('Аннотация добавлена.');
  }

  removeAnnotation(annotationId: string): void {
    const article = this.selectedArticle;
    if (!article) {
      return;
    }
    this.storage.updateAnnotations(
      article.id,
      article.annotations.filter((item) => item.id !== annotationId)
    );
    this.showStatus('Аннотация удалена.');
  }

  onAnnotationAddError(message: string): void {
    this.showStatus(message);
  }

  onTitleDraftChange(value: string): void {
    this.titleDraft.set(value);
  }

  onContentDraftChange(value: string): void {
    this.contentDraft.set(value);
  }

  private syncDraftsFromArticle(article: Article | null): void {
    this.titleDraft.set(article?.title ?? '');
    this.contentDraft.set(article?.content ?? '');
  }

  private showStatus(message: string): void {
    this.status.set(message);
    this.clearStatusTimer();
    this.hideStatusTimer = setTimeout(() => {
      this.status.set('');
      this.hideStatusTimer = null;
    }, 2500);
  }

  private clearStatusTimer(): void {
    if (this.hideStatusTimer) {
      clearTimeout(this.hideStatusTimer);
      this.hideStatusTimer = null;
    }
  }
}
