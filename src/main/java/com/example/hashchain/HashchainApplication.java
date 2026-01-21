package com.example.hashchain;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class HashchainApplication {

	public static void main(String[] args) {
		SpringApplication.run(HashchainApplication.class, args);
	}

}
