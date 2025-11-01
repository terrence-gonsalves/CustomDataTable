import { LightningElement, api } from 'lwc';

export default class ContactDataTableGrid extends LightningElement {
    @api contacts;
    @api columns;
    @api sortDirection;
    @api sortBy;
    @api draftValues;

    handleInternalSort(event) {
        this.dispatchEvent(new CustomEvent('sort', { detail: event.detail }));
    }

    handleInternalSave(event) {
        this.dispatchEvent(new CustomEvent('save', { detail: event.detail }));
    }
}

