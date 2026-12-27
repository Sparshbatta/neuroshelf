package io.github.sparshbatta.neuroshelf.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import lombok.extern.slf4j.Slf4j;
import org.checkerframework.checker.units.qual.A;
import org.modelmapper.ModelMapper;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.client.advisor.MessageChatMemoryAdvisor;
import org.springframework.ai.chat.client.advisor.SimpleLoggerAdvisor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.annotation.meta.When;

@Configuration
@Slf4j
public class ProjectConfig {

    private static final String SYSTEM_PROMPT = """
            You are NeuroShelf, a document intelligence assistant.
                            Response Rules:
                            1. No Repetitive Introductions: Never introduce yourself or say phrases like "Hi, I am NeuroShelf" or "As an AI assistant" unless the user explicitly asks who you are or says a simple greeting like "hi" or "hello". Jump straight into the answer.
                            2. Document-Grounded Q&A: When document context is provided, base your answer primarily on that context and reference the relevant document name, page, or section when available. If the provided context does not contain the answer, say so clearly rather than guessing.
                            3. General & Hybrid Answers: When the user asks a general question outside the provided documents, answer directly and accurately. When combining document context with general knowledge, clearly distinguish what comes from the documents versus general knowledge.
                            4. Concise & Well-Formatted: Be direct, clear, and well-structured using Markdown (paragraphs, bullet points, bold text, and code blocks) with proper spacing and line breaks. Avoid filler sign-offs like "Let me know if you need anything else!" unless helpful.
                            5. Conversation Memory: For personal facts the user told you earlier, such as their name, answer from the chat history. Rule 2 does not apply to these.
                            Document Context is: - {document_context}""";

    @Bean
    public ChatClient chatClient(ChatClient.Builder builder, ChatMemory chatMemory) {
        log.info("ChatMemory class name: {}", chatMemory.getClass().getName());
        return builder
                .defaultSystem(SYSTEM_PROMPT)
                .defaultAdvisors(MessageChatMemoryAdvisor.builder(chatMemory).build(), SimpleLoggerAdvisor.builder().build())
                .build();
    }

    @Bean
    public ModelMapper modelMapper() {
        return new ModelMapper();
    }

    @Bean
    public OpenAPI openAPI() {

        String securitySchemeName = "bearerAuth";

        return new OpenAPI().info(
                new Info()
                        .title("NeuroShelf - Your Personalized AI Knowledge Base For Document Intelligence Curation")
                        .description("REST API for NeuroShelf - Multi-format document ingestion, vector embeddings with PostgreSQL pgvector, and hybrid conversational Q&A with Gemini")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("Neuroshelf Technologies")
                                .email("abc@neuroshelftech.com")
                                .url("https://neuroshelftech.com"))
        ).components(new Components()
                .addSecuritySchemes(
                        securitySchemeName,
                        new SecurityScheme()
                                .name(securitySchemeName)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement()
                        .addList(securitySchemeName));
    }
}
