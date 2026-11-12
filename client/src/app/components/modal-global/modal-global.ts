import { Component, inject } from '@angular/core';
import { Modal } from '../../services/modal.service';

@Component({
  selector: 'app-modal-global',
  styleUrl: './modal-global.css',
  templateUrl: './modal-global.html',
})
export class ModalGlobal {
  modalS = inject(Modal);
}
