package com.example.assurant_vehicle;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class AssurantVehicleApplication {

	public static void main(String[] args) {
		SpringApplication.run(AssurantVehicleApplication.class, args);
	}

}
