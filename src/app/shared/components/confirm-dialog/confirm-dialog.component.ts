import { Component, HostListener, inject } from '@angular/core';
import { ConfirmService } from '../../../core/services/confirm.service';

@Component({
    selector: 'app-confirm-dialog',
    standalone: true,
    templateUrl: './confirm-dialog.component.html',
    styleUrl: './confirm-dialog.component.css'
})
export class ConfirmDialogComponent {
    confirm = inject(ConfirmService);

    @HostListener('document:keydown.escape')
    onEscape(): void {
        if (this.confirm.abierto()) this.confirm.responder(false);
    }
}