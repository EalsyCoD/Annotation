import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-article-editor',
  imports: [FormsModule],
  templateUrl: './article-editor.component.html',
  styleUrl: './article-editor.component.scss'
})
export class ArticleEditorComponent implements OnChanges {
  @Input({ required: true }) title = '';
  @Input({ required: true }) content = '';

  @Output() save = new EventEmitter<{ title: string; content: string }>();
  @Output() titleChange = new EventEmitter<string>();
  @Output() contentChange = new EventEmitter<string>();

  titleDraft = '';
  contentDraft = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['title']) {
      this.titleDraft = this.title;
    }
    if (changes['content']) {
      this.contentDraft = this.content;
    }
  }

  emitSave(): void {
    this.save.emit({ title: this.titleDraft, content: this.contentDraft });
  }

  onTitleInput(value: string): void {
    this.titleDraft = value;
    this.titleChange.emit(value);
  }

  onContentInput(value: string): void {
    this.contentDraft = value;
    this.contentChange.emit(value);
  }
}
