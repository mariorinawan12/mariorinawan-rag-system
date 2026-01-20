// components/Chat/ChatLanding.jsx
import ChatInputBox from './ChatInputBox';
import './ChatLanding.css';

const ChatLanding = ({
    input,
    setInput,
    onSend,
    isLoading,
    onUploadClick,
    onKBPickerClick,
    selectedDocCount = 0,
    pipelineMode,
    onPipelineModeChange
}) => {
    const hasSelectedDocs = selectedDocCount > 0;

    return (
        <div className="chat-landing">
            <div className="chat-landing-content">
                {/* Greeting */}
                <div className="chat-landing-greeting">
                    <div className="chat-landing-icon">💬</div>
                    <h1 className="chat-landing-title">
                        {hasSelectedDocs
                            ? "Ask me about your documents"
                            : "What can I help with?"
                        }
                    </h1>
                </div>

                {/* Input Box */}
                <ChatInputBox
                    input={input}
                    setInput={setInput}
                    onSend={onSend}
                    isLoading={isLoading}
                    onUploadClick={onUploadClick}
                    onKBPickerClick={onKBPickerClick}
                    selectedDocCount={selectedDocCount}
                    pipelineMode={pipelineMode}
                    onPipelineModeChange={onPipelineModeChange}
                    showModeToggle={true}
                    placeholder={hasSelectedDocs
                        ? "Ask anything about your documents..."
                        : "Ask anything..."
                    }
                />
            </div>
        </div>
    );
};

export default ChatLanding;
