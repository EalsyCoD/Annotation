import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
  ViewEncapsulation
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TextAnnotation } from '../../../../core/models/annotation.model';

@Component({
  selector: 'app-annotation-panel',
  imports: [CommonModule, FormsModule],
  templateUrl: './annotation-panel.component.html',
  styleUrl: './annotation-panel.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class AnnotationPanelComponent implements AfterViewInit, OnChanges {
  @ViewChild('annotationHost') annotationHost?: ElementRef<HTMLDivElement>;

  @Input({ required: true }) content = '';
  @Input({ required: true }) annotations: TextAnnotation[] = [];

  @Output() add = new EventEmitter<{ start: number; end: number; color: string; note: string }>();
  @Output() remove = new EventEmitter<string>();
  @Output() addError = new EventEmitter<string>();

  selectedColor = '#0ea5e9';
  annotationNote = '';
  pendingRange: { start: number; end: number } | null = null;
  tooltipText = '';
  tooltipX = 0;
  tooltipY = 0;
  isTooltipVisible = false;

  ngAfterViewInit(): void {
    this.renderAnnotatedText();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['content'] || changes['annotations']) {
      queueMicrotask(() => this.renderAnnotatedText());
    }
  }

  @HostListener('document:selectionchange')
  onDocumentSelectionChange(): void {
    this.captureSelection();
  }

  captureSelection(): void {
    const host = this.annotationHost?.nativeElement;
    if (!host) {
      this.pendingRange = null;
      return;
    }

    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
      this.pendingRange = null;
      return;
    }

    const range = selection.getRangeAt(0);
    if (!host.contains(range.commonAncestorContainer)) {
      this.pendingRange = null;
      return;
    }

    const start = this.computeOffset(host, range.startContainer, range.startOffset);
    const end = this.computeOffset(host, range.endContainer, range.endOffset);
    const normalizedStart = Math.min(start, end);
    const normalizedEnd = Math.max(start, end);

    this.pendingRange = normalizedStart === normalizedEnd ? null : { start: normalizedStart, end: normalizedEnd };
  }

  emitAdd(): void {
    if (!this.pendingRange) {
      this.addError.emit('Выделите текст в блоке "Аннотирование".');
      return;
    }

    if (!this.annotationNote.trim()) {
      this.addError.emit('Введите текст аннотации.');
      return;
    }

    this.add.emit({
      start: this.pendingRange.start,
      end: this.pendingRange.end,
      color: this.selectedColor,
      note: this.annotationNote.trim()
    });

    this.pendingRange = null;
    this.annotationNote = '';
    window.getSelection()?.removeAllRanges();
  }

  onHostMouseMove(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    const annotationElement = target?.closest('.annotation') as HTMLElement | null;
    const note = annotationElement?.dataset['note']?.trim();

    if (!note) {
      this.hideTooltip();
      return;
    }

    this.tooltipText = note;
    this.tooltipX = event.clientX + 12;
    this.tooltipY = event.clientY + 18;
    this.isTooltipVisible = true;
  }

  hideTooltip(): void {
    this.isTooltipVisible = false;
  }

  private renderAnnotatedText(): void {
    const host = this.annotationHost?.nativeElement;
    if (!host) {
      return;
    }

    host.innerHTML = '';
    const text = this.content ?? '';
    const sorted = [...this.annotations].sort((a, b) => a.start - b.start);
    let cursor = 0;

    for (const annotation of sorted) {
      const safeStart = Math.max(0, Math.min(annotation.start, text.length));
      const safeEnd = Math.max(0, Math.min(annotation.end, text.length));
      if (safeEnd <= safeStart) {
        continue;
      }

      if (cursor < safeStart) {
        host.append(document.createTextNode(text.slice(cursor, safeStart)));
      }

      const span = document.createElement('span');
      span.className = 'annotation';
      span.style.setProperty('--annotation-color', annotation.color);
      span.title = annotation.note;
      span.dataset['note'] = annotation.note;
      span.textContent = text.slice(safeStart, safeEnd);
      host.append(span);
      cursor = safeEnd;
    }

    if (cursor < text.length) {
      host.append(document.createTextNode(text.slice(cursor)));
    }
  }

  private computeOffset(host: HTMLElement, container: Node, offset: number): number {
    const range = document.createRange();
    range.selectNodeContents(host);
    range.setEnd(container, offset);
    return range.toString().length;
  }
}
