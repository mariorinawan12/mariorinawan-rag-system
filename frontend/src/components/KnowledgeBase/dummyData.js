// components/KnowledgeBase/data/dummyData.js

export const DUMMY_TAGS = [
    { tag_id: 'tag_1', name: 'Work', color: '#007aff', item_count: 5 },
    { tag_id: 'tag_2', name: 'Personal', color: '#34c759', item_count: 3 },
    { tag_id: 'tag_3', name: 'Research', color: '#ff9500', item_count: 8 },
];

export const DUMMY_ITEMS = [
    // Root level folders
    {
        item_id: 'folder_1',
        name: 'Project Alpha',
        type: 'folder',
        parent_id: null,
        created_at: '2024-12-25T10:00:00Z',
        is_favorite: true,
        tags: ['tag_1'],
        children_count: 3,
    },
    {
        item_id: 'folder_2',
        name: 'Meeting Notes',
        type: 'folder',
        parent_id: null,
        created_at: '2024-12-20T10:00:00Z',
        is_favorite: false,
        tags: ['tag_1', 'tag_2'],
        children_count: 5,
    },
    {
        item_id: 'folder_3',
        name: 'Research Papers',
        type: 'folder',
        parent_id: null,
        created_at: '2024-12-15T10:00:00Z',
        is_favorite: false,
        tags: ['tag_3'],
        children_count: 12,
    },
    // Root level files
    {
        item_id: 'doc_1',
        name: 'Company Overview.pdf',
        type: 'file',
        parent_id: null,
        status: 'completed',
        created_at: '2024-12-22T10:00:00Z',
        is_favorite: true,
        tags: ['tag_1'],
        file_size: 2456000,
    },
    {
        item_id: 'doc_2',
        name: 'Budget 2024.xlsx',
        type: 'file',
        parent_id: null,
        status: 'completed',
        created_at: '2024-12-18T10:00:00Z',
        is_favorite: false,
        tags: ['tag_1', 'tag_2'],
        file_size: 156000,
    },
    // Inside folder_1 (Project Alpha)
    {
        item_id: 'doc_3',
        name: 'Project Plan.pdf',
        type: 'file',
        parent_id: 'folder_1',
        status: 'completed',
        created_at: '2024-12-24T10:00:00Z',
        is_favorite: false,
        tags: ['tag_1'],
        file_size: 890000,
    },
    {
        item_id: 'doc_4',
        name: 'Requirements.docx',
        type: 'file',
        parent_id: 'folder_1',
        status: 'parsed',
        created_at: '2024-12-23T10:00:00Z',
        is_favorite: true,
        tags: ['tag_1'],
        file_size: 234000,
    },
    {
        item_id: 'folder_4',
        name: 'Designs',
        type: 'folder',
        parent_id: 'folder_1',
        created_at: '2024-12-22T10:00:00Z',
        is_favorite: false,
        tags: ['tag_1'],
        children_count: 4,
    },
    // Inside folder_2 (Meeting Notes)
    {
        item_id: 'note_1',
        name: 'Weekly Standup - Dec 20',
        type: 'note',
        parent_id: 'folder_2',
        status: 'completed',
        created_at: '2024-12-20T10:00:00Z',
        is_favorite: false,
        tags: ['tag_2'],
    },
    {
        item_id: 'note_2',
        name: 'Client Call Summary',
        type: 'note',
        parent_id: 'folder_2',
        status: 'completed',
        created_at: '2024-12-19T10:00:00Z',
        is_favorite: true,
        tags: ['tag_1', 'tag_2'],
    },
    // Inside folder_4 (Designs - nested)
    {
        item_id: 'doc_5',
        name: 'Mockup v1.fig',
        type: 'file',
        parent_id: 'folder_4',
        status: 'completed',
        created_at: '2024-12-21T10:00:00Z',
        is_favorite: false,
        tags: ['tag_1'],
        file_size: 5670000,
    },
];

// Helper functions
export const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
};

export const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
};