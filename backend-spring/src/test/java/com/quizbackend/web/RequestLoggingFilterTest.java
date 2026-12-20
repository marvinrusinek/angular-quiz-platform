package com.quizbackend.web;

import com.quizbackend.interview.InterviewQuestionRepository;
import com.quizbackend.interview.InterviewSessionRepository;
import com.quizbackend.quiz.QuizRepository;
import com.quizbackend.quiz.QuizResourceRepository;
import com.quizbackend.quiz.QuizService;
import com.quizbackend.quiz.dto.QuizMetadataDto;
import jakarta.servlet.ServletException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.slf4j.MDC;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;

/**
 * T7: server-generated request IDs and structured logs, through the real filter chain. Structured JSON logging is switched on here
 * (production turns it on with {@code LOGGING_STRUCTURED_FORMAT_CONSOLE=logstash}) so the tests read the actual JSON lines and prove the
 * field names AND types match the Node backend: timestamp, level, message, requestId, method, route, status, durationMs.
 */
@SpringBootTest(properties = "logging.structured.format.console=logstash")
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = "cors.allowed-origins=https://marvinrusinek.github.io")
@ExtendWith(OutputCaptureExtension.class)
class RequestLoggingFilterTest {

    private static final Pattern UUID_V4 =
            Pattern.compile("^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$");
    private static final String ALLOWED_ORIGIN = "https://marvinrusinek.github.io";
    private static final ObjectMapper JSON = new ObjectMapper();

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private QuizRepository quizRepository;

    @MockitoBean
    private QuizService quizService;

    @MockitoBean
    private InterviewQuestionRepository interviewQuestionRepository;

    @MockitoBean
    private InterviewSessionRepository interviewSessionRepository;

    @MockitoBean
    private QuizResourceRepository quizResourceRepository;

    private static QuizMetadataDto quiz() {
        return new QuizMetadataDto("rxjs", "RxJS", "s", "i", "intermediate", List.of(), 9);
    }

    private static String requestId(MvcResult result) {
        return result.getResponse().getHeader("X-Request-Id");
    }

    /** Every JSON log line the captured output holds (the structured format writes one object per line). */
    private static List<JsonNode> jsonLines(CapturedOutput output) {
        List<JsonNode> nodes = new ArrayList<>();
        for (String line : output.getAll().split("\\R")) {
            String trimmed = line.trim();
            if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
                try {
                    nodes.add(JSON.readTree(trimmed));
                } catch (RuntimeException ignored) {
                    // not one of our lines
                }
            }
        }
        return nodes;
    }

    private static List<JsonNode> accessLines(CapturedOutput output) {
        return jsonLines(output).stream().filter(n -> "request completed".equals(n.path("message").asString())).toList();
    }

    private static JsonNode accessLineFor(CapturedOutput output, String requestId) {
        return accessLines(output).stream()
                .filter(n -> requestId.equals(n.path("requestId").asString()))
                .findFirst()
                .orElseThrow(() -> new AssertionError("no access-log line for request " + requestId + " in:\n" + output.getAll()));
    }

    @Test
    void everyResponseCarriesAFreshUuidV4RequestId() throws Exception {
        when(quizService.listQuizMetadata()).thenReturn(List.of(quiz()));

        MvcResult ok = mockMvc.perform(get("/api/quizzes")).andReturn();
        MvcResult missing = mockMvc.perform(get("/api/no-such-route")).andReturn();
        MvcResult preflight = mockMvc.perform(options("/api/quizzes/rxjs/check")
                .header("Origin", ALLOWED_ORIGIN)
                .header("Access-Control-Request-Method", "POST")
                .header("Access-Control-Request-Headers", "content-type")).andReturn();

        Set<String> ids = new HashSet<>();
        for (MvcResult r : List.of(ok, missing, preflight)) {
            assertThat(requestId(r)).matches(UUID_V4);
            ids.add(requestId(r));
        }
        assertThat(ids).hasSize(3);
        assertThat(ok.getResponse().getStatus()).isEqualTo(200);
        assertThat(missing.getResponse().getStatus()).isEqualTo(404);
        assertThat(preflight.getResponse().getHeader("Access-Control-Allow-Origin")).isEqualTo(ALLOWED_ORIGIN);
    }

    @Test
    void ignoresAnXRequestIdSentByTheClient(CapturedOutput output) throws Exception {
        when(quizService.listQuizMetadata()).thenReturn(List.of(quiz()));

        MvcResult result = mockMvc.perform(get("/api/quizzes").header("X-Request-Id", "attacker-chosen-id")).andReturn();

        assertThat(requestId(result)).matches(UUID_V4);
        assertThat(output.getAll()).doesNotContain("attacker-chosen-id");
    }

    @Test
    void exposesTheIdToAnAllowedOriginWithoutChangingTheAllowedRequestHeaders() throws Exception {
        when(quizService.listQuizMetadata()).thenReturn(List.of(quiz()));

        MvcResult actual = mockMvc.perform(get("/api/quizzes").header("Origin", ALLOWED_ORIGIN)).andReturn();
        assertThat(actual.getResponse().getHeader("Access-Control-Allow-Origin")).isEqualTo(ALLOWED_ORIGIN);
        assertThat(actual.getResponse().getHeader("Access-Control-Expose-Headers")).containsIgnoringCase("X-Request-Id");

        MvcResult preflight = mockMvc.perform(options("/api/quizzes/rxjs/check")
                .header("Origin", ALLOWED_ORIGIN)
                .header("Access-Control-Request-Method", "POST")
                .header("Access-Control-Request-Headers", "content-type, x-question-receipt")).andReturn();
        assertThat(preflight.getResponse().getHeader("Access-Control-Allow-Headers"))
                .containsIgnoringCase("X-Question-Receipt")
                .doesNotContainIgnoringCase("X-Request-Id");
    }

    @Test
    void grantsNothingToADisallowedOriginButStillReturnsAnId() throws Exception {
        when(quizService.listQuizMetadata()).thenReturn(List.of(quiz()));

        MvcResult actual = mockMvc.perform(get("/api/quizzes").header("Origin", "https://evil.example")).andReturn();
        assertThat(actual.getResponse().getHeader("Access-Control-Allow-Origin")).isNull();
        assertThat(actual.getResponse().getHeader("Access-Control-Expose-Headers")).isNull();
        assertThat(requestId(actual)).matches(UUID_V4);

        MvcResult preflight = mockMvc.perform(options("/api/quizzes/rxjs/check")
                .header("Origin", "https://evil.example")
                .header("Access-Control-Request-Method", "POST")).andReturn();
        assertThat(preflight.getResponse().getHeader("Access-Control-Allow-Origin")).isNull();
        assertThat(preflight.getResponse().getHeader("Access-Control-Expose-Headers")).isNull();
        assertThat(requestId(preflight)).matches(UUID_V4);
    }

    @Test
    void writesOneStructuredAccessLineWithTheSameFieldNamesAndTypesAsNode(CapturedOutput output) throws Exception {
        when(quizService.getQuizMetadata("rxjs")).thenReturn(quiz());

        String id = requestId(mockMvc.perform(get("/api/quizzes/rxjs")).andReturn());
        JsonNode line = accessLineFor(output, id);

        assertThat(line.path("timestamp").asString()).isNotEmpty();
        assertThat(Instant.parse(line.path("timestamp").asString())).isNotNull();
        assertThat(line.path("level").asString()).isEqualTo("INFO");
        assertThat(line.path("message").asString()).isEqualTo("request completed");
        assertThat(line.path("requestId").asString()).isEqualTo(id);
        assertThat(line.path("method").asString()).isEqualTo("GET");
        assertThat(line.path("route").asString()).startsWith("/api/quizzes/:");
        assertThat(line.path("status").isNumber()).isTrue();
        assertThat(line.path("status").asInt()).isEqualTo(200);
        assertThat(line.path("durationMs").isNumber()).isTrue();
        assertThat(line.path("durationMs").asDouble()).isGreaterThanOrEqualTo(0.0);
        // the names are aligned with Node: no @timestamp, no Logstash-only extras
        assertThat(line.has("@timestamp")).isFalse();
        assertThat(line.has("@version")).isFalse();
        assertThat(line.has("level_value")).isFalse();
    }

    @Test
    void logsTheRouteTemplateAndNeverTheRawUrlQueryHeadersOrCredentials(CapturedOutput output) throws Exception {
        when(quizService.getQuizMetadata("SECRETQUIZID")).thenReturn(quiz());

        MvcResult result = mockMvc.perform(get("/api/quizzes/SECRETQUIZID")
                .queryParam("token", "SECRETQUERY")
                .header("Authorization", "Bearer SECRETBEARER")
                .header("X-Attempt-Receipt", "SECRETATTEMPTRECEIPT")
                .header("X-Question-Receipt", "SECRETQUESTIONRECEIPT")
                .header("Idempotency-Key", "SECRETIDEMPOTENCY")).andReturn();

        JsonNode line = accessLineFor(output, requestId(result));
        assertThat(line.path("route").asString()).isEqualTo("/api/quizzes/:quizId");
        for (String secret : List.of("SECRETQUIZID", "SECRETQUERY", "SECRETBEARER", "SECRETATTEMPTRECEIPT",
                "SECRETQUESTIONRECEIPT", "SECRETIDEMPOTENCY", "token=")) {
            assertThat(output.getAll()).doesNotContain(secret);
        }
    }

    @Test
    void anUnmatchedRouteIsLoggedAsUnmatched(CapturedOutput output) throws Exception {
        MvcResult result = mockMvc.perform(get("/api/who/knows/42")).andReturn();

        JsonNode line = accessLineFor(output, requestId(result));
        assertThat(line.path("route").asString()).isEqualTo("UNMATCHED");
        assertThat(line.path("level").asString()).isEqualTo("WARN");
        assertThat(line.path("status").asInt()).isEqualTo(404);
        assertThat(output.getAll()).doesNotContain("who/knows");
    }

    @Test
    void aSuccessfulHealthCheckIsNotLogged(CapturedOutput output) throws Exception {
        MvcResult result = mockMvc.perform(get("/api/health")).andReturn();

        assertThat(result.getResponse().getStatus()).isEqualTo(200);
        assertThat(requestId(result)).matches(UUID_V4);
        assertThat(accessLines(output)).noneMatch(n -> "/api/health".equals(n.path("route").asString()));
    }

    @Test
    void isolatesConcurrentRequestsAndLeavesNoIdOnTheThreads(CapturedOutput output) throws Exception {
        when(quizService.getQuizMetadata(anyString())).thenReturn(quiz());
        int requests = 48;
        ExecutorService pool = Executors.newFixedThreadPool(8);
        try {
            List<Callable<String[]>> tasks = new ArrayList<>();
            for (int i = 0; i < requests; i++) {
                String path = i % 2 == 0 ? "/api/quizzes/q" + i : "/api/no-such-route-" + i;
                tasks.add(() -> {
                    MvcResult r = mockMvc.perform(get(path)).andReturn();
                    // the filter's finally has run on this worker thread: nothing may be left in its MDC
                    return new String[] {requestId(r), String.valueOf(r.getResponse().getStatus()), MDC.get("requestId")};
                });
            }
            Set<String> ids = new HashSet<>();
            List<String[]> results = new ArrayList<>();
            for (Future<String[]> f : pool.invokeAll(tasks)) {
                results.add(f.get());
            }
            for (String[] r : results) {
                assertThat(r[0]).matches(UUID_V4);
                assertThat(r[2]).as("MDC left on a worker thread").isNull();
                ids.add(r[0]);
            }
            assertThat(ids).hasSize(requests);
            for (String[] r : results) {
                JsonNode line = accessLineFor(output, r[0]);
                assertThat(line.path("status").asInt()).isEqualTo(Integer.parseInt(r[1]));
                assertThat(line.path("route").asString()).isEqualTo(r[1].equals("200") ? "/api/quizzes/:quizId" : "UNMATCHED");
            }
        } finally {
            pool.shutdownNow();
        }
        assertThat(MDC.get("requestId")).isNull();
    }

    @Test
    void anExceptionThatEscapesTheChainIsLoggedAsA500AndTheMdcIsStillCleared(CapturedOutput output) {
        when(quizService.getQuizMetadata("boom")).thenThrow(new IllegalStateException("secret internal detail"));

        assertThatThrownBy(() -> mockMvc.perform(get("/api/quizzes/boom"))).isInstanceOf(ServletException.class);

        List<JsonNode> serverErrors = accessLines(output).stream().filter(n -> n.path("status").asInt() == 500).toList();
        assertThat(serverErrors).hasSize(1);
        assertThat(serverErrors.get(0).path("level").asString()).isEqualTo("ERROR");
        assertThat(serverErrors.get(0).path("route").asString()).isEqualTo("/api/quizzes/:quizId");
        assertThat(serverErrors.get(0).path("requestId").asString()).matches(UUID_V4);
        assertThat(MDC.get("requestId")).isNull();
    }

    @Test
    void aResponsePolicyBlockedResponseStillCarriesTheRequestIdThatTheLogUses(CapturedOutput output) throws Exception {
        MvcResult result = mockMvc.perform(get("/test/response-policy/active/forbidden-top-level")).andReturn();

        assertThat(result.getResponse().getStatus()).isEqualTo(500);
        String id = requestId(result);
        assertThat(id).as("the guard's reset() must not drop the request ID").matches(UUID_V4);
        assertThat(accessLineFor(output, id).path("status").asInt()).isEqualTo(500);
        // the guard's own log line names the route template, never the raw URI
        assertThat(output.getAll()).contains("blocked GET");
    }
}
