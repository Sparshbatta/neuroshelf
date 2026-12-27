package io.github.sparshbatta.neuroshelf.config;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Data
@Configuration
@ConfigurationProperties(prefix="app")
public class AppProperties {

    private RagProperties rag = new RagProperties();
    private CorsProperties cors = new CorsProperties();

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class CorsProperties {
        private String[] allowedOrigins=new String[]{"http://localhost:5173", "http://127.0.0.1:5173"};
        private String allowedMethods="GET,POST,PUT,DELETE,OPTIONS";
        private String allowedHeaders="*";
    }

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class RagProperties {
        private int chunkSize=700;
        private int minChunkSizeChars=350;
        private int minChunkLengthToEmbed=5;
        private int maxNumChunks=10000;
        private int chunkOverlap=100;
        private int topK=2;
        private double similarityThreshold=0.0;
    }
}
