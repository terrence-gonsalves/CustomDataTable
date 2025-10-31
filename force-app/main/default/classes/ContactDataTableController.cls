public with sharing class ContactDataTableController {

    /**
     * @description Retrieves contacts from the database
     * @param searchTerm The search term to filter contacts
     * @return List<Contact> The list of contacts
     */
    @AuraEnabled(cacheable=true)
    public static List<Contact> getContacts(String searchTerm) {
        try {
            String query = 'SELECT Id, FirstName, LastName, Email, Phone, Title, Account.Name, AccountId FROM Contact';

            if (String.isNotBlank(searchTerm)) {
                String searchPattern = '%' + String.escapeSingleQuotes(searchTerm) + '%';
                query += ' WHERE (Name LIKE :searchPattern OR Email LIKE :searchPattern OR Phone LIKE :searchPattern)';
            }

            query += ' ORDER BY LastName ASC, FirstName ASC limit 1000';

            return Database.query(query);
        } catch (Exception e) {
            throw new AuraHandledException('Error retrieving contacts: ' + e.getMessage());
        }
    }

    /**
     * @description Retrieves accounts from the database
     * @return List<Account> The list of accounts
     */
    @AuraEnabled(cacheable=true)
    public static List<Account> getAccounts() {
        try {
            return [ SELECT Id, Name FROM Account WHERE Id IN (SELECT AccountId FROM Contact WHERE AccountId != null) ORDER BY Name ASC LIMIT 200 ];
        } catch (Exception e) {
            throw new AuraHandledException('Error retrieving accounts: ' + e.getMessage());
        }
    }

    /**
     * @description Updates contacts in the database
     * @param contacts The list of contacts to update
     * @return List<Contact> The list of updated contacts
     */
    @AuraEnabled
    public static List<Contact> updateContacts(List<Contact> contacts) {
        try {
            update contacts;

            // query and return the updated contacts
            Set<Id> contactIds =  new Set<Id>();

            for (Contact c : contacts) {
                contactIds.add(c.Id);
            }

            return [ SELECT Id, FirstName, LastName, Email, Phone, Title, Account.Name, AccountId FROM Contact WHERE Id IN :contactIds ];
        } catch (Exception e) {
            throw new AuraHandledException('Error updating contacts: ' + e.getMessage());
        }
    }

    // placeholder for now as I have no delete functionality in the component (yet)
    @AuraEnabled
    public static void deleteContacts(List<Contact> contacts) {
        try {
            delete contacts;
        } catch (Exception e) {
            throw new AuraHandledException('Error deleting contacts: ' + e.getMessage());
        }
    }
}