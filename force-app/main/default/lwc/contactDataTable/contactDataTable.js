import { LightningElement, track, wire, api } from 'lwc';
import getContacts from '@salesforce/apex/ContactDataTableController.getContacts';
import getAccounts from '@salesforce/apex/ContactDataTableController.getAccounts';
import updateContacts from '@salesforce/apex/ContactDataTableController.updateContacts';
import { refreshApex } from '@salesforce/apex';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import FORM_FACTOR from '@salesforce/client/formFactor';

const COLUMNS = [
    { label: 'First Name', fieldName: 'FirstName', type: 'text', sortable: true, editable: true },
    { label: 'Last Name', fieldName: 'LastName', type: 'text', sortable: true, editable: true },
    { label: 'Email', fieldName: 'Email', type: 'email', sortable: true, editable: true },
    { label: 'Phone', fieldName: 'Phone', type: 'phone', sortable: true, editable: true },
    { label: 'Title', fieldName: 'Title', type: 'text', sortable: true, editable: true },
    { label: 'Account Name', fieldName: 'AccountName', type: 'text', sortable: true, editable: false }
];

export default class ContactDataTable extends LightningElement {
    @api title = 'Contact Data Table';
    columns = COLUMNS;
    @track allContacts = [];
    @track contacts = [];
    @track sortBy;
    @track sortDirection = 'asc';
    @track searchTerm = '';
    @track selectedAccountId = 'all';
    @track accountOptions = [];
    
    // pagination
    @track pageNumber = 1;
    @track pageSize = 25;
    @track totalRecords = 0;
    
    draftValues = [];
    wiredContactsResult;
    isLoading = false;

    @wire(getContacts, { searchTerm: '$searchTerm' })
    wiredContacts(result) {
        this.wiredContactsResult = result;
        this.isLoading = true;
        
        if (result.data) {
            this.allContacts = result.data.map(contact => {
                return {
                    ...contact,
                    AccountName: contact.Account ? contact.Account.Name : ''
                };
            });

            this.totalRecords = this.allContacts.length;
            this.paginateData();
            this.isLoading = false;
        } else if (result.error) {
            this.showToast('Error', 'Error loading contacts: ' + result.error.body.message, 'error');
            this.allContacts = [];
            this.contacts = [];
            this.isLoading = false;
        }
    }

    @wire(getAccounts)
    wiredAccounts({ data, error }) {
        if (data) {
            this.accountOptions = [
                { label: 'All Accounts', value: 'all' },
                ...data.map(account => ({
                    label: account.Name,
                    value: account.Id
                }))
            ];
        } else if (error) {
            this.showToast('Error', 'Error loading accounts: ' + error.body.message, 'error');
        }
    }

    handleSearchKeyChange(event) {
        this.searchTerm = event.target.value;
        this.pageNumber = 1; // Reset to first page
    }
    
    handleSort(event) {
        this.sortBy = event.detail.fieldName;
        this.sortDirection = event.detail.sortDirection;
        this.sortData(this.sortBy, this.sortDirection);
    }

    sortData(fieldName, direction) {
        let parseData = JSON.parse(JSON.stringify(this.allContacts));
        let keyValue = (a) => {
            return a[fieldName];
        };

        let isReverse = direction === 'asc' ? 1 : -1;

        parseData.sort((x, y) => {
            x = keyValue(x) ? keyValue(x) : '';
            y = keyValue(y) ? keyValue(y) : '';

            return isReverse * ((x > y) - (y > x));
        });

        this.allContacts = parseData;
        this.paginateData();
    }
    
    async handleSave(event) {
        const updatedFields = event.detail.draftValues;
        this.isLoading = true;

        try {
            const contactsToUpdate = updatedFields.map(draft => {
                const fields = { Id: draft.Id };
                Object.keys(draft).forEach(key => {
                    if (key !== 'Id') {
                        fields[key] = draft[key];
                    }
                });

                return fields;
            });

            await updateContacts({ contacts: contactsToUpdate });

            this.showToast('Success', 'Contacts updated successfully!', 'success');
            
            this.draftValues = [];
            
            await refreshApex(this.wiredContactsResult);

        } catch (error) {
            this.showToast('Error', 'Error updating contacts: ' + error.body.message, 'error');
        } finally {
            this.isLoading = false;
        }
    }
    
    paginateData() {
        const start = (this.pageNumber - 1) * this.pageSize;
        const end = this.pageNumber * this.pageSize;
        this.contacts = this.allContacts.slice(start, end);
    }

    handlePrevious() {
        if (this.pageNumber > 1) {
            this.pageNumber--;
            this.paginateData();
        }
    }

    handleNext() {
        if (this.pageNumber < this.totalPages) {
            this.pageNumber++;
            this.paginateData();
        }
    }
    
    get totalPages() {
        return Math.ceil(this.totalRecords / this.pageSize);
    }

    get isFirstPage() {
        return this.pageNumber === 1;
    }

    get isLastPage() {
        return this.pageNumber >= this.totalPages;
    }

    get displayingFrom() {
        return this.totalRecords === 0 ? 0 : ((this.pageNumber - 1) * this.pageSize) + 1;
    }

    get displayingTo() {
        const to = this.pageNumber * this.pageSize;
        return to > this.totalRecords ? this.totalRecords : to;
    }

    showToast(title, message, variant) {
        this.dispatchEvent(
            new ShowToastEvent({
                title: title,
                message: message,
                variant: variant
            })
        );
    }

    get isMobile() {
        return FORM_FACTOR === 'Small';
    }

    get isNotMobile() {
        return !this.isMobile;
    }
}