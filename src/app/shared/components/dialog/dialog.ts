import { Component, contentChild, input, model, output } from '@angular/core';
import { DialogModule } from 'primeng/dialog';
import { Button } from '../button/button';
import { ButtonModule } from 'primeng/button';
import { DialogContent } from '@shared/abstractions/dialog/dialog-content';
import { Zone } from 'src/app/core';


@Component({
  selector: 'hta-dialog',
  imports: [DialogModule, Button, ButtonModule],
  templateUrl: './dialog.html',
  styleUrl: './dialog.css',
})
export class Dialog {
  title = input<string>('');
  show = model<boolean>(false);
  labelConfirm = input<string>('Confirmar');
  labelCancel = input<string>('Cancelar');
  disabledConfirm = input<boolean>(false);

  confirm = output<any>();
  cancel = output<void>();

  content = contentChild<DialogContent>("content");

  confirmHandler(): void {
    const content = this.content();
    if (!content) {
      this.confirm.emit(undefined);
      this.show.set(false);
      return;
    }

    if (!content.isInvalid()) {
      const data = content.getData();
      this.confirm.emit(data);
      this.show.set(false);
      content.getForm()?.reset();
    } else {
      content.getForm()?.markAllAsTouched();
    }
  }

  cancelHandler(): void {
    this.cancel.emit();
    this.content()?.getForm()?.reset();
    this.show.set(false);
  }
}


