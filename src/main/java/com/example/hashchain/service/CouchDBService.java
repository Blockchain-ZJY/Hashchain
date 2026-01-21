package com.example.hashchain.service;

import com.example.hashchain.model.Block;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class CouchDBService {
    private static final Logger logger = LoggerFactory.getLogger(CouchDBService.class);

    private final RestTemplate restTemplate;
    private final String couchDbUrl;
    private final String dbName;

    public CouchDBService(RestTemplateBuilder builder,
            @Value("${couchdb.url:http://localhost:5984}") String url,
            @Value("${couchdb.db-name:hashchain}") String dbName) {
        this.dbName = dbName;

        if (url.contains("@")) {
            // Extract credentials
            String credentials = url.substring(url.indexOf("//") + 2, url.indexOf("@"));
            String[] parts = credentials.split(":");

            // Remove credentials from the URL stored for requests
            this.couchDbUrl = url.replace(credentials + "@", "");

            if (parts.length == 2) {
                this.restTemplate = builder.basicAuthentication(parts[0], parts[1]).build();
            } else {
                this.restTemplate = builder.build();
            }
        } else {
            this.couchDbUrl = url;
            this.restTemplate = builder.build();
        }
    }

    public void saveBlock(Block block) {
        String url = couchDbUrl + "/" + dbName + "/" + block.getHash();
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Block> entity = new HttpEntity<>(block, headers);
            restTemplate.put(url, entity);
            logger.info("Block {} saved to CouchDB", block.getHash());
        } catch (Exception e) {
            logger.error("Failed to save block to CouchDB: {}", e.getMessage());
            throw e;
        }
    }

    public Optional<Block> getBlock(String hash) {
        String url = couchDbUrl + "/" + dbName + "/" + hash;
        try {
            Block block = restTemplate.getForObject(url, Block.class);
            return Optional.ofNullable(block);
        } catch (Exception e) {
            logger.warn("Block {} not found in CouchDB", hash);
            return Optional.empty();
        }
    }

    public Optional<Block> findByIndex(int index) {
        String url = couchDbUrl + "/" + dbName + "/_find";
        String query = "{\"selector\": {\"index\": " + index + "}, \"limit\": 1}";
        return executeQuery(url, query);
    }

    public List<Block> findByEventData(String searchText) {
        String url = couchDbUrl + "/" + dbName + "/_find";
        // Search within the events array for either eventId or payload containing
        // searchText
        String query = "{" +
                "  \"selector\": {" +
                "    \"events\": {" +
                "      \"$elemMatch\": {" +
                "        \"$or\": [" +
                "          {\"eventId\": {\"$regex\": \".*" + searchText + ".*\"}}," +
                "          {\"payload\": {\"$regex\": \".*" + searchText + ".*\"}}" +
                "        ]" +
                "      }" +
                "    }" +
                "  }" +
                "}";
        return executeListQuery(url, query);
    }

    public List<Block> getAllBlocks(int limit) {
        String url = couchDbUrl + "/" + dbName + "/_find";
        String query = "{\"selector\": {\"index\": {\"$gt\": -1}}, \"sort\": [{\"index\": \"desc\"}], \"limit\": "
                + limit + "}";
        return executeListQuery(url, query);
    }

    private Optional<Block> executeQuery(String url, String queryJson) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<String> entity = new HttpEntity<>(queryJson, headers);
            CouchDBResponse response = restTemplate.postForObject(url, entity, CouchDBResponse.class);
            if (response != null && response.getDocs() != null && !response.getDocs().isEmpty()) {
                return Optional.of(response.getDocs().get(0));
            }
        } catch (Exception e) {
            logger.error("Query failed: {}", e.getMessage());
        }
        return Optional.empty();
    }

    private List<Block> executeListQuery(String url, String queryJson) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<String> entity = new HttpEntity<>(queryJson, headers);
            CouchDBResponse response = restTemplate.postForObject(url, entity, CouchDBResponse.class);
            if (response != null && response.getDocs() != null) {
                return response.getDocs();
            }
        } catch (Exception e) {
            logger.error("List query failed: {}", e.getMessage());
        }
        return new ArrayList<>();
    }

    // Helper class for CouchDB _find response
    private static class CouchDBResponse {
        private List<Block> docs;

        public List<Block> getDocs() {
            return docs;
        }

        public void setDocs(List<Block> docs) {
            this.docs = docs;
        }
    }
}
