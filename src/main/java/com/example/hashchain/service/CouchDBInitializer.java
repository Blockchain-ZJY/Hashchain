package com.example.hashchain.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.beans.factory.annotation.Autowired;

@Component
public class CouchDBInitializer implements CommandLineRunner {
    private static final Logger logger = LoggerFactory.getLogger(CouchDBInitializer.class);

    @Value("${couchdb.url}")
    private String couchDbUrl;

    @Value("${couchdb.db-name}")
    private String dbName;

    @Autowired
    private BlockService blockService;

    @Override
    public void run(String... args) {
        RestTemplate restTemplate = new RestTemplate();
        String cleanCouchDbUrl = couchDbUrl;

        // Add basic auth if credentials are in the URL
        if (couchDbUrl.contains("@")) {
            String credentials = couchDbUrl.substring(couchDbUrl.indexOf("//") + 2, couchDbUrl.indexOf("@"));
            String[] parts = credentials.split(":");
            if (parts.length == 2) {
                restTemplate.getInterceptors().add(
                        new org.springframework.http.client.support.BasicAuthenticationInterceptor(parts[0], parts[1]));
            }
            cleanCouchDbUrl = couchDbUrl.replace(credentials + "@", "");
        }

        String url = cleanCouchDbUrl + "/" + dbName;
        try {
            restTemplate.getForEntity(url, String.class);
            logger.info("CouchDB database '{}' already exists.", dbName);
            createIndexes(restTemplate, cleanCouchDbUrl);
        } catch (Exception e) {
            logger.info("CouchDB database '{}' does not exist. Creating...", dbName);
            try {
                restTemplate.put(url, null);
                logger.info("Successfully created CouchDB database '{}'.", dbName);
                createIndexes(restTemplate, cleanCouchDbUrl);
            } catch (Exception ex) {
                logger.error("Failed to create CouchDB database: {}", ex.getMessage());
                logger.error("Please ensure CouchDB is running at {} and credentials are correct.", couchDbUrl);
            }
        }
        // Initialize BlockService after DB is ready
        blockService.init();
    }

    private void createIndexes(RestTemplate restTemplate, String baseUrl) {
        String indexUrl = baseUrl + "/" + dbName + "/_index";
        org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
        headers.setContentType(org.springframework.http.MediaType.APPLICATION_JSON);

        // Index for 'index' field
        String indexPayload = "{\"index\": {\"fields\": [\"index\"]}, \"name\": \"index-idx\", \"type\": \"json\"}";
        try {
            org.springframework.http.HttpEntity<String> entity = new org.springframework.http.HttpEntity<>(indexPayload,
                    headers);
            restTemplate.postForEntity(indexUrl, entity, String.class);
            logger.info("Created index on 'index' field.");
        } catch (Exception e) {
            logger.warn("Failed to create index on 'index': {}", e.getMessage());
        }

        // Index for 'events' field
        String eventsIndexPayload = "{\"index\": {\"fields\": [\"events\"]}, \"name\": \"events-idx\", \"type\": \"json\"}";
        try {
            org.springframework.http.HttpEntity<String> entity = new org.springframework.http.HttpEntity<>(
                    eventsIndexPayload, headers);
            restTemplate.postForEntity(indexUrl, entity, String.class);
            logger.info("Created index on 'events' field.");
        } catch (Exception e) {
            logger.warn("Failed to create index on 'events': {}", e.getMessage());
        }
    }
}
