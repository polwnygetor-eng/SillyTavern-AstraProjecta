import { getLucideIconMarkup } from '@/packages/ui-kit/dom/icons/lucide.js';
import { formatCreationDisplay, formatChatDateLabel } from '../shared/chat-date-utils.js';
import { applyPreviewToElement, getPreviewSignature } from '../shared/chat-preview-utils.js';
import { formatChatFileNameDisplay } from '../shared/chat-filename-utils.js';

const CHAT_ITEM_CLASS = 'chat-manager-chat-list-item';
const COUNTER_ICON = getLucideIconMarkup('message-circle-more');
const EXPORT_JSON_ICON = getLucideIconMarkup('download');
const EXPORT_TEXT_ICON = getLucideIconMarkup('file-text');
const DELETE_ICON = getLucideIconMarkup('trash-2');
const RENAME_ICON = getLucideIconMarkup('pencil-line');
const TAG_ICON = getLucideIconMarkup('bookmark');

/**
 * Factory for rendering chat list rows within the current panel.
 * Decouples DOM interaction logic from the main panel controller.
 */
export function createChatListView({
    getCurrentChatId,
    openChatById,
    promptRenameChat,
    promptDeleteChat,
    exportChatAsJsonl,
    exportChatAsText,
    categories,
    getActiveEntityName,
}) {
    const rowRefs = new Map();
    let lastSignature = '';
    let lastChatOrder = [];
    const lastChatSignatureMap = new Map();
    const lastChatDataMap = new Map();

    function normalizeChatId(value) {
        return typeof value === 'string' ? value.trim().toLowerCase() : '';
    }

    function buildChatSignature(chat) {
        const previewSig = getPreviewSignature(chat?.previewBackground);
        const creationSig = Number.isFinite(chat?.createdAt)
            ? String(chat.createdAt)
            : (chat?.createdAtRaw || '');
        return `${chat?.file_name ?? ''}#${chat?.last_mes ?? ''}#${previewSig}#${creationSig}`;
    }

    function rebuildSignatureFromMap() {
        if (!lastChatOrder.length) {
            lastSignature = '';
            return;
        }
        lastSignature = lastChatOrder.map(chatId => lastChatSignatureMap.get(chatId) || '').join('|');
    }

    function updateSignatureForChat(chatIdLower, chat) {
        if (!chatIdLower) return;
        const signature = buildChatSignature(chat);
        lastChatSignatureMap.set(chatIdLower, signature);
        rebuildSignatureFromMap();
    }

    function rememberRow(chatId, row) {
        const key = normalizeChatId(chatId);
        if (!key) return;
        rowRefs.set(key, row);
    }

    function forgetAllRows() {
        rowRefs.clear();
    }

    function findRow(chatId) {
        const key = normalizeChatId(chatId);
        if (!key) return null;
        return rowRefs.get(key) || null;
    }

    function createActionButton({ title, iconSvg, onClick }) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'chatActionButton';
        button.title = title;
        button.setAttribute('aria-label', title);
        button.innerHTML = iconSvg;
        button.addEventListener('click', (event) => {
            event.stopPropagation();
            onClick?.();
        });
        return button;
    }

    function updateCreationForRow(row, chat) {
        if (!row) return;
        const chronology = row.querySelector('.chatDates');
        if (!chronology) return;
        const creationInfo = formatCreationDisplay(chat);
        const existing = chronology.querySelector('.chatCreated');

        if (!creationInfo) {
            if (existing) existing.remove();
        } else if (existing) {
            existing.textContent = creationInfo.label;
            existing.title = creationInfo.title;
        } else {
            const createdEl = document.createElement('small');
            createdEl.className = 'chatDate chatCreated';
            createdEl.textContent = creationInfo.label;
            createdEl.title = creationInfo.title;
            chronology.append(createdEl);
        }

        row.dataset.createdAt = Number.isFinite(chat?.createdAt) ? String(chat.createdAt) : '';
    }

    function updateSelection(currentChatId) {
        const currentLower = normalizeChatId(currentChatId);
        rowRefs.forEach((row, chatIdLower) => {
            row.classList.toggle('selected', currentLower && chatIdLower === currentLower);
        });
    }

    function render(containerEl, items, { isSearchActive }) {
        const currentId = getCurrentChatId?.();
        const currentIdLower = normalizeChatId(currentId) || null;
        const nowMs = Date.now();
        const entityName = typeof getActiveEntityName === 'function' ? getActiveEntityName() : '';

        if (!items || items.length === 0) {
            const emptyMessage = isSearchActive
                ? 'No chats match your search.'
                : 'No recent chats for this entity.';
            containerEl.innerHTML = `<div class="chat-list-empty">${emptyMessage}</div>`;
            lastSignature = '';
            lastChatOrder = [];
            lastChatSignatureMap.clear();
            lastChatDataMap.clear();
            return;
        }

        const signatureParts = [];
        const order = [];
        for (const chat of items) {
            const chatIdLower = normalizeChatId(chat?.file_name);
            order.push(chatIdLower);
            signatureParts.push(buildChatSignature(chat));
        }
        const nextSignature = signatureParts.join('|');
        if (lastSignature === nextSignature && containerEl.childElementCount > 0 && rowRefs.size > 0) {
            updateSelection(currentId);
            return;
        }

        containerEl.innerHTML = '';
        forgetAllRows();
        lastChatOrder = order;
        lastChatSignatureMap.clear();
        lastChatDataMap.clear();

        for (const chat of items) {
            const chatId = String(chat.file_name || '').trim();
            const chatIdLower = normalizeChatId(chatId);
            const row = document.createElement('div');
            row.className = CHAT_ITEM_CLASS;
            row.dataset.chatId = chatId;
            row.classList.toggle('selected', currentIdLower ? chatIdLower === currentIdLower : chatId === currentId);

            applyPreviewToElement(row, chat.previewBackground);
            rememberRow(chatId, row);
            if (chatIdLower) {
                lastChatSignatureMap.set(chatIdLower, buildChatSignature(chat));
                lastChatDataMap.set(chatIdLower, chat);
            }

            row.addEventListener('click', async () => {
                if (chatId === currentId) return;
                try { await openChatById(chatId); } catch {}
            });

            const chatName = document.createElement('div');
            chatName.className = 'chatName';
            const { displayName, title } = formatChatFileNameDisplay(chatId, { entityName });
            chatName.textContent = displayName;
            chatName.title = title || chatId;

            const chatDate = document.createElement('div');
            chatDate.className = 'chatDate';
            const dateMeta = formatChatDateLabel(chat, { nowMs });
            chatDate.textContent = dateMeta.text;
            chatDate.title = dateMeta.title;

            const chronology = document.createElement('div');
            chronology.className = 'chatDates';
            chronology.append(chatDate);

            const chatMessage = document.createElement('div');
            chatMessage.className = 'chatMessage';
            chatMessage.textContent = chat.mes || '';
            chatMessage.title = chat.mes || '';

            const footer = document.createElement('div');
            footer.className = 'chatFooter';

            const counterBlock = document.createElement('div');
            counterBlock.className = 'counterBlock';
            counterBlock.innerHTML = COUNTER_ICON;
            const counterValue = document.createElement('span');
            counterValue.className = 'counterValue';
            counterValue.textContent = String(dateMeta.messageCount);
            counterBlock.appendChild(counterValue);

            const fileSize = document.createElement('span');
            fileSize.className = 'fileSize';
            fileSize.textContent = chat.file_size || '';
            fileSize.title = chat.file_size || '';

            const exportJsonBtn = createActionButton({
                title: 'Export JSONL chat file',
                iconSvg: EXPORT_JSON_ICON,
                onClick: () => { void exportChatAsJsonl?.(chatId); },
            });
            exportJsonBtn.classList.add('chatActionExportJsonl');

            const exportTextBtn = createActionButton({
                title: 'Download chat as plain text document',
                iconSvg: EXPORT_TEXT_ICON,
                onClick: () => { void exportChatAsText?.(chatId); },
            });
            exportTextBtn.classList.add('chatActionExportText');

            const deleteBtn = createActionButton({
                title: 'Delete chat file',
                iconSvg: DELETE_ICON,
                onClick: () => { void promptDeleteChat(chatId); },
            });
            deleteBtn.classList.add('chatActionDelete');

            const renameBtn = createActionButton({
                title: 'Rename chat file',
                iconSvg: RENAME_ICON,
                onClick: () => { void promptRenameChat(chatId); },
            });
            renameBtn.classList.add('chatActionRename');

            const tagBtn = createActionButton({
                title: 'Assign categories',
                iconSvg: TAG_ICON,
                onClick: () => {
                    try { categories.openAssignModal(chatId); } catch (err) {
                        console?.error?.('Failed to open category modal', err);
                    }
                },
            });
            tagBtn.classList.add('chatActionTag', 'chat-manager-tag-btn');

            footer.append(
                counterBlock,
                fileSize,
                exportJsonBtn,
                exportTextBtn,
                deleteBtn,
                renameBtn,
                tagBtn,
            );

            row.append(chatName, chronology, chatMessage, footer);
            updateCreationForRow(row, chat);
            containerEl.appendChild(row);
        }

        lastSignature = nextSignature;
    }

    return {
        render,
        updatePreview(chatId, preview) {
            const row = findRow(chatId);
            if (!row) return;
            const chatIdLower = normalizeChatId(chatId);
            const chat = lastChatDataMap.get(chatIdLower) || null;
            if (chat) {
                chat.previewBackground = preview || null;
                updateSignatureForChat(chatIdLower, chat);
            }
            applyPreviewToElement(row, preview);
        },
        updateCreation(chatId, chat) {
            const row = findRow(chatId);
            if (!row) return;
            const chatIdLower = normalizeChatId(chatId);
            if (chat && chatIdLower) {
                lastChatDataMap.set(chatIdLower, chat);
                updateSignatureForChat(chatIdLower, chat);
            }
            updateCreationForRow(row, chat);
        },
        updateSelection,
        itemClassName: CHAT_ITEM_CLASS,
    };
}
