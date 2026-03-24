import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Article } from '../../../../core/models/article.model';

@Component({
  selector: 'app-article-list',
  imports: [CommonModule],
  templateUrl: './article-list.component.html',
  styleUrl: './article-list.component.scss'
})
export class ArticleListComponent {
  @Input({ required: true }) articles: Article[] = [];
  @Input() selectedArticleId: string | null = null;

  @Output() create = new EventEmitter<void>();
  @Output() select = new EventEmitter<string>();
  @Output() delete = new EventEmitter<string>();
}
