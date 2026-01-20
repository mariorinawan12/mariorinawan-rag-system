    // components/Chat/index.jsx
    import { useRef } from 'react';
    import ChatLanding from './ChatLanding';
    import ChatHeader from './ChatHeader';
    import ChatInputBox from './ChatInputBox';
    import MessageArea from './MessageArea';
    import './Chat.css';

    const Chat = ({
        sessionName,
        messages,
        isLoading,
        streamingMessage,
        hasMoreMessages,
        isLoadingMore,
        onLoadMore,
        input,
        setInput,
        onSend,
        onUploadClick,
        onKBPickerClick,
        selectedDocCount,
        onDeleteMessage,
        pipelineMode,
        onPipelineModeChange
    }) => {
        const hasMessages = messages && messages.length > 0;
        const scrollAreaRef = useRef(null);

        return (
            <div className="chat-container">
                {hasMessages ? (
                    /* Single scroll area - header, messages, input all inside */
                    <div className="chat-scroll-area" ref={scrollAreaRef}>
                        {/* Sticky Header */}
                        <ChatHeader sessionName={sessionName} />

                        {/* Messages */}
                        <MessageArea
                            messages={messages}
                            isLoading={isLoading}
                            streamingMessage={streamingMessage}
                            hasMore={hasMoreMessages}
                            isLoadingMore={isLoadingMore}
                            onLoadMore={onLoadMore}
                            onDeleteMessage={onDeleteMessage}
                            scrollContainerRef={scrollAreaRef}
                        />

                        {/* Sticky Input at bottom */}
                        <div className="chat-input-sticky">
                            <ChatInputBox
                                input={input}
                                setInput={setInput}
                                onSend={onSend}
                                isLoading={isLoading || streamingMessage?.isStreaming}
                                onUploadClick={onUploadClick}
                                onKBPickerClick={onKBPickerClick}
                                selectedDocCount={selectedDocCount}
                                pipelineMode={pipelineMode}
                                onPipelineModeChange={onPipelineModeChange}
                                showModeToggle={true}
                            />
                        </div>
                    </div>
                ) : (
                    <ChatLanding
                        input={input}
                        setInput={setInput}
                        onSend={onSend}
                        isLoading={isLoading}
                        onUploadClick={onUploadClick}
                        onKBPickerClick={onKBPickerClick}
                        selectedDocCount={selectedDocCount}
                        pipelineMode={pipelineMode}
                        onPipelineModeChange={onPipelineModeChange}
                    />
                )}
            </div>
        );
    };

    export default Chat;